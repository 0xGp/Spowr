// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {IERC20} from "./interfaces/IERC20.sol";
import {SalaryStream} from "./SalaryStream.sol";

/// @title StreamClaim
/// @notice Prototype: Worker lists a funded stream at a discount; buyer pays and collects Accrued.
/// @dev Worker must `assignClaimant(streamId, address(this))` first. Not a lending market.
contract StreamClaim {
    struct Offer {
        uint256 streamId;
        address worker;
        uint128 price;
        address buyer;
        bool open;
        bool settled;
    }

    SalaryStream public immutable streams;
    IERC20 public immutable token;
    uint256 public nextOfferId;
    mapping(uint256 => Offer) public offers;

    event OfferCreated(uint256 indexed offerId, uint256 indexed streamId, address worker, uint256 price);
    event OfferBought(uint256 indexed offerId, address indexed buyer, uint256 price);
    event OfferCollected(uint256 indexed offerId, address indexed buyer, uint256 amount);

    error ZeroAddress();
    error ZeroAmount();
    error NotWorker();
    error NotBuyer();
    error NotOpen();
    error NotBought();
    error TransferFailed();
    error UnknownOffer();
    error ClaimantRequired();
    error AlreadySettled();

    constructor(address streams_, address token_) {
        if (streams_ == address(0) || token_ == address(0)) revert ZeroAddress();
        streams = SalaryStream(streams_);
        token = IERC20(token_);
    }

    /// @notice Worker opens an offer. Must already assign this contract as claimant.
    function createOffer(uint256 streamId, uint256 price) external returns (uint256 offerId) {
        if (price == 0 || price > type(uint128).max) revert ZeroAmount();
        (address employer, address worker,,,,,) = streams.streams(streamId);
        if (employer == address(0)) revert UnknownOffer();
        if (msg.sender != worker) revert NotWorker();
        if (streams.claimant(streamId) != address(this)) revert ClaimantRequired();

        offerId = ++nextOfferId;
        offers[offerId] = Offer({
            streamId: streamId,
            worker: worker,
            price: uint128(price),
            buyer: address(0),
            open: true,
            settled: false
        });
        emit OfferCreated(offerId, streamId, worker, price);
    }

    /// @notice Buyer pays discounted price to Worker; later `collect` pulls Accrued.
    function buy(uint256 offerId) external {
        Offer storage o = offers[offerId];
        if (o.streamId == 0) revert UnknownOffer();
        if (!o.open) revert NotOpen();

        o.open = false;
        o.buyer = msg.sender;
        if (!token.transferFrom(msg.sender, o.worker, o.price)) revert TransferFailed();
        emit OfferBought(offerId, msg.sender, o.price);
    }

    /// @notice Buyer collects Accrued via this contract's claimant rights on SalaryStream.
    function collect(uint256 offerId) external {
        Offer storage o = offers[offerId];
        if (o.streamId == 0) revert UnknownOffer();
        if (o.buyer == address(0)) revert NotBought();
        if (msg.sender != o.buyer) revert NotBuyer();
        if (o.settled) revert AlreadySettled();

        uint256 beforeBal = token.balanceOf(address(this));
        streams.withdraw(o.streamId);
        uint256 got = token.balanceOf(address(this)) - beforeBal;
        o.settled = true;
        if (got > 0) {
            if (!token.transfer(o.buyer, got)) revert TransferFailed();
        }
        emit OfferCollected(offerId, o.buyer, got);
    }
}
