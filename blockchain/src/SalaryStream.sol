// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {IERC20} from "./interfaces/IERC20.sol";

/// @title SalaryStream
/// @notice Funded salary streams: Employer locks a Deposit; Worker withdraws Accrued;
///         Cancel returns only Unvested (Clawback Rule).
contract SalaryStream {
    struct Stream {
        address employer;
        address worker;
        uint128 deposit;
        uint128 withdrawn;
        uint64 start;
        uint64 end;
        bool cancelled;
    }

    IERC20 public immutable token;
    uint256 public nextStreamId;
    mapping(uint256 => Stream) public streams;

    event StreamCreated(
        uint256 indexed streamId,
        address indexed employer,
        address indexed worker,
        uint256 deposit,
        uint64 start,
        uint64 end
    );
    event Withdrawn(uint256 indexed streamId, address indexed worker, uint256 amount);
    event Cancelled(
        uint256 indexed streamId,
        uint256 toWorker,
        uint256 toEmployer
    );

    error ZeroAddress();
    error ZeroAmount();
    error BadSchedule();
    error TransferFailed();
    error NotWorker();
    error NotEmployer();
    error NothingToWithdraw();
    error AlreadyCancelled();
    error UnknownStream();

    /// @param token_ tUSD8 (or test mock) ERC-20 with 6 decimals on Aevum.
    constructor(address token_) {
        if (token_ == address(0)) revert ZeroAddress();
        token = IERC20(token_);
    }

    /// @notice Create a Salary Stream and lock the Deposit from the Employer.
    /// @param worker Recipient who may Withdraw Accrued.
    /// @param amount Deposit in token base units.
    /// @param start Accrual start (unix seconds).
    /// @param end Accrual end; must be > start.
    /// @return streamId New stream id.
    function createStream(address worker, uint256 amount, uint64 start, uint64 end)
        external
        returns (uint256 streamId)
    {
        if (worker == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();
        if (end <= start) revert BadSchedule();
        if (amount > type(uint128).max) revert ZeroAmount();

        // Pull Deposit first so a failed transfer leaves no orphan Stream.
        if (!token.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();

        streamId = ++nextStreamId;
        // amount checked against uint128.max above
        streams[streamId] = Stream({
            employer: msg.sender,
            worker: worker,
            deposit: uint128(amount),
            withdrawn: 0,
            start: start,
            end: end,
            cancelled: false
        });

        emit StreamCreated(streamId, msg.sender, worker, amount, start, end);
    }

    /// @notice Accrued amount for a stream at the current timestamp (not net of withdrawn).
    function accrued(uint256 streamId) public view returns (uint256) {
        Stream storage s = streams[streamId];
        if (s.employer == address(0)) revert UnknownStream();
        return _accrued(s, block.timestamp);
    }

    /// @notice Worker withdraws newly Accrued funds.
    function withdraw(uint256 streamId) external {
        Stream storage s = streams[streamId];
        if (s.employer == address(0)) revert UnknownStream();
        if (s.cancelled) revert AlreadyCancelled();
        if (msg.sender != s.worker) revert NotWorker();

        uint256 totalAccrued = _accrued(s, block.timestamp);
        uint256 amount = totalAccrued - s.withdrawn;
        if (amount == 0) revert NothingToWithdraw();

        // totalAccrued <= deposit (uint128)
        s.withdrawn = uint128(totalAccrued);
        emit Withdrawn(streamId, s.worker, amount);
        if (!token.transfer(s.worker, amount)) revert TransferFailed();
    }

    /// @notice Employer cancels: Worker keeps Accrued unpaid; Unvested returns to Employer.
    function cancel(uint256 streamId) external {
        Stream storage s = streams[streamId];
        if (s.employer == address(0)) revert UnknownStream();
        if (msg.sender != s.employer) revert NotEmployer();
        if (s.cancelled) revert AlreadyCancelled();

        uint256 totalAccrued = _accrued(s, block.timestamp);
        uint256 toWorker = totalAccrued - s.withdrawn;
        uint256 toEmployer = uint256(s.deposit) - totalAccrued;

        s.cancelled = true;
        // totalAccrued <= deposit (uint128)
        s.withdrawn = uint128(totalAccrued);
        emit Cancelled(streamId, toWorker, toEmployer);

        if (toWorker > 0) {
            if (!token.transfer(s.worker, toWorker)) revert TransferFailed();
        }
        if (toEmployer > 0) {
            if (!token.transfer(s.employer, toEmployer)) revert TransferFailed();
        }
    }

    function _accrued(Stream storage s, uint256 timestamp) private view returns (uint256) {
        if (timestamp <= s.start) return 0;
        if (timestamp >= s.end) return s.deposit;
        uint256 elapsed = timestamp - s.start;
        uint256 span = uint256(s.end) - s.start;
        return (uint256(s.deposit) * elapsed) / span;
    }
}
