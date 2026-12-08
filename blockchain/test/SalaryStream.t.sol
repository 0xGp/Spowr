// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {SalaryStream} from "../src/SalaryStream.sol";
import {MockERC20} from "./mocks/MockERC20.sol";

/// @notice Seam: SalaryStream public ABI (create / accrued / withdraw / cancel).
contract SalaryStreamTest is Test {
    MockERC20 internal token;
    SalaryStream internal streams;

    address internal employer = makeAddr("employer");
    address internal worker = makeAddr("worker");
    address internal stranger = makeAddr("stranger");

    uint256 internal constant DEPOSIT = 3_000_000; // 3.00 tUSD8 (6 decimals)
    uint64 internal start;
    uint64 internal duration = 3_000; // 3000 seconds for easy maths

    function setUp() public {
        token = new MockERC20();
        streams = new SalaryStream(address(token));
        token.mint(employer, 100_000_000);
        start = uint64(block.timestamp + 100);
        vm.prank(employer);
        token.approve(address(streams), type(uint256).max);
    }

    /// S1: create locks the exact Deposit.
    function test_create_locksDeposit() public {
        vm.prank(employer);
        uint256 id = streams.createStream(worker, DEPOSIT, start, start + duration);

        assertEq(token.balanceOf(address(streams)), DEPOSIT);
        assertEq(token.balanceOf(employer), 100_000_000 - DEPOSIT);

        (
            address e,
            address w,
            uint128 deposit,
            uint128 withdrawn,
            uint64 s,
            uint64 en,
            bool cancelled
        ) = streams.streams(id);
        assertEq(e, employer);
        assertEq(w, worker);
        assertEq(uint256(deposit), DEPOSIT);
        assertEq(uint256(withdrawn), 0);
        assertEq(s, start);
        assertEq(en, start + duration);
        assertFalse(cancelled);
    }

    /// S7: bad inputs revert.
    function test_create_revertsBadInputs() public {
        vm.startPrank(employer);
        vm.expectRevert(SalaryStream.ZeroAddress.selector);
        streams.createStream(address(0), DEPOSIT, start, start + duration);

        vm.expectRevert(SalaryStream.ZeroAmount.selector);
        streams.createStream(worker, 0, start, start + duration);

        vm.expectRevert(SalaryStream.BadSchedule.selector);
        streams.createStream(worker, DEPOSIT, start, start);
        vm.stopPrank();
    }

    /// S2: Accrued grows linearly mid-stream, capped at Deposit.
    function test_accrued_linearAndCapped() public {
        vm.prank(employer);
        uint256 id = streams.createStream(worker, DEPOSIT, start, start + duration);

        assertEq(streams.accrued(id), 0);

        vm.warp(start + 1_000); // 1/3 of duration
        assertEq(streams.accrued(id), DEPOSIT / 3);

        vm.warp(start + duration + 50);
        assertEq(streams.accrued(id), DEPOSIT);
    }

    /// S3: Worker withdraws Accrued; second withdraw only new Accrued.
    function test_withdraw_paysAccruedOnly() public {
        vm.prank(employer);
        uint256 id = streams.createStream(worker, DEPOSIT, start, start + duration);

        vm.warp(start + 1_000);
        vm.prank(worker);
        streams.withdraw(id);
        assertEq(token.balanceOf(worker), DEPOSIT / 3);

        vm.warp(start + 2_000);
        vm.prank(worker);
        streams.withdraw(id);
        assertEq(token.balanceOf(worker), (DEPOSIT * 2) / 3);
    }

    /// S5: non-Worker cannot Withdraw.
    function test_withdraw_revertsNonWorker() public {
        vm.prank(employer);
        uint256 id = streams.createStream(worker, DEPOSIT, start, start + duration);
        vm.warp(start + 1_000);

        vm.prank(stranger);
        vm.expectRevert(SalaryStream.NotWorker.selector);
        streams.withdraw(id);
    }

    /// S4: Cancel — Worker keeps Accrued; Employer gets Unvested.
    function test_cancel_splitsAccruedAndUnvested() public {
        vm.prank(employer);
        uint256 id = streams.createStream(worker, DEPOSIT, start, start + duration);

        vm.warp(start + 1_000);
        uint256 employerBefore = token.balanceOf(employer);

        vm.prank(employer);
        streams.cancel(id);

        assertEq(token.balanceOf(worker), DEPOSIT / 3);
        assertEq(token.balanceOf(employer), employerBefore + (DEPOSIT - DEPOSIT / 3));
        assertEq(token.balanceOf(address(streams)), 0);

        (,,,,,, bool cancelled) = streams.streams(id);
        assertTrue(cancelled);
    }

    /// S6: non-Employer cannot Cancel.
    function test_cancel_revertsNonEmployer() public {
        vm.prank(employer);
        uint256 id = streams.createStream(worker, DEPOSIT, start, start + duration);

        vm.prank(stranger);
        vm.expectRevert(SalaryStream.NotEmployer.selector);
        streams.cancel(id);
    }

    function test_withdraw_revertsWhenNothingAccrued() public {
        vm.prank(employer);
        uint256 id = streams.createStream(worker, DEPOSIT, start, start + duration);

        vm.prank(worker);
        vm.expectRevert(SalaryStream.NothingToWithdraw.selector);
        streams.withdraw(id);
    }

    function test_cancel_revertsIfAlreadyCancelled() public {
        vm.prank(employer);
        uint256 id = streams.createStream(worker, DEPOSIT, start, start + duration);
        vm.prank(employer);
        streams.cancel(id);

        vm.prank(employer);
        vm.expectRevert(SalaryStream.AlreadyCancelled.selector);
        streams.cancel(id);
    }
}
