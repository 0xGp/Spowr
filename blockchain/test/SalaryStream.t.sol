// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {SalaryStream} from "../src/SalaryStream.sol";
import {MockERC20} from "./mocks/MockERC20.sol";

/// @notice Seam: SalaryStream public ABI.
contract SalaryStreamTest is Test {
    MockERC20 internal token;
    SalaryStream internal streams;

    address internal employer = makeAddr("employer");
    address internal worker = makeAddr("worker");
    address internal stranger = makeAddr("stranger");
    address internal manager = makeAddr("manager");

    uint256 internal constant DEPOSIT = 3_000_000;
    uint64 internal start;
    uint64 internal duration = 3_000;

    function setUp() public {
        token = new MockERC20();
        streams = new SalaryStream(address(token));
        token.mint(employer, 100_000_000);
        start = uint64(block.timestamp + 100);
        vm.prank(employer);
        token.approve(address(streams), type(uint256).max);
    }

    function test_create_locksDeposit() public {
        vm.prank(employer);
        uint256 id = streams.createStream(worker, DEPOSIT, start, start + duration);

        assertEq(token.balanceOf(address(streams)), DEPOSIT);
        (address e, address w, uint128 deposit,,,, bool cancelled) = streams.streams(id);
        assertEq(e, employer);
        assertEq(w, worker);
        assertEq(uint256(deposit), DEPOSIT);
        assertFalse(cancelled);
    }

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

    function test_accrued_linearAndCapped() public {
        vm.prank(employer);
        uint256 id = streams.createStream(worker, DEPOSIT, start, start + duration);
        assertEq(streams.accrued(id), 0);
        vm.warp(start + 1_000);
        assertEq(streams.accrued(id), DEPOSIT / 3);
        vm.warp(start + duration + 50);
        assertEq(streams.accrued(id), DEPOSIT);
    }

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

    function test_withdraw_revertsNonWorker() public {
        vm.prank(employer);
        uint256 id = streams.createStream(worker, DEPOSIT, start, start + duration);
        vm.warp(start + 1_000);
        vm.prank(stranger);
        vm.expectRevert(SalaryStream.NotAuthorized.selector);
        streams.withdraw(id);
    }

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
    }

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

    function test_manager_createsWithinCap() public {
        vm.prank(employer);
        streams.setManager(manager, uint128(DEPOSIT));

        vm.prank(manager);
        uint256 id = streams.createStreamAsManager(employer, worker, DEPOSIT, start, start + duration);
        (address e,,,,,,) = streams.streams(id);
        assertEq(e, employer);
        assertEq(token.balanceOf(address(streams)), DEPOSIT);
    }

    function test_manager_revertsOverCap() public {
        vm.prank(employer);
        streams.setManager(manager, uint128(DEPOSIT / 2));

        vm.prank(manager);
        vm.expectRevert(SalaryStream.ExceedsCap.selector);
        streams.createStreamAsManager(employer, worker, DEPOSIT, start, start + duration);
    }

    function test_manager_revertsStranger() public {
        vm.prank(employer);
        streams.setManager(manager, uint128(DEPOSIT));

        vm.prank(stranger);
        vm.expectRevert(SalaryStream.NotManager.selector);
        streams.createStreamAsManager(employer, worker, DEPOSIT, start, start + duration);
    }

    function test_claimant_canWithdraw() public {
        address claim = makeAddr("claimant");
        vm.prank(employer);
        uint256 id = streams.createStream(worker, DEPOSIT, start, start + duration);
        vm.prank(worker);
        streams.assignClaimant(id, claim);

        vm.warp(start + 1_000);
        vm.prank(claim);
        streams.withdraw(id);
        assertEq(token.balanceOf(claim), DEPOSIT / 3);
        assertEq(token.balanceOf(worker), 0);
    }
}
