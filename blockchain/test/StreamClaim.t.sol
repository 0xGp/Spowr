// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {SalaryStream} from "../src/SalaryStream.sol";
import {StreamClaim} from "../src/StreamClaim.sol";
import {MockERC20} from "./mocks/MockERC20.sol";

contract StreamClaimTest is Test {
    MockERC20 internal token;
    SalaryStream internal streams;
    StreamClaim internal claims;

    address internal employer = makeAddr("employer");
    address internal worker = makeAddr("worker");
    address internal buyer = makeAddr("buyer");

    uint256 internal constant DEPOSIT = 3_000_000;
    uint256 internal constant PRICE = 900_000; // discount vs full accrued later
    uint64 internal start;
    uint64 internal duration = 3_000;

    function setUp() public {
        token = new MockERC20();
        streams = new SalaryStream(address(token));
        claims = new StreamClaim(address(streams), address(token));
        token.mint(employer, 10_000_000);
        token.mint(buyer, 10_000_000);
        start = uint64(block.timestamp + 10);
        vm.prank(employer);
        token.approve(address(streams), type(uint256).max);
        vm.prank(buyer);
        token.approve(address(claims), type(uint256).max);
    }

    function test_claim_buyAndCollect() public {
        vm.prank(employer);
        uint256 streamId = streams.createStream(worker, DEPOSIT, start, start + duration);

        vm.prank(worker);
        streams.assignClaimant(streamId, address(claims));

        vm.prank(worker);
        uint256 offerId = claims.createOffer(streamId, PRICE);

        vm.prank(buyer);
        claims.buy(offerId);
        assertEq(token.balanceOf(worker), PRICE);

        vm.warp(start + duration);
        vm.prank(buyer);
        claims.collect(offerId);

        assertEq(token.balanceOf(buyer), 10_000_000 - PRICE + DEPOSIT);
    }

    function test_claim_createRequiresClaimant() public {
        vm.prank(employer);
        uint256 streamId = streams.createStream(worker, DEPOSIT, start, start + duration);
        vm.prank(worker);
        vm.expectRevert(StreamClaim.ClaimantRequired.selector);
        claims.createOffer(streamId, PRICE);
    }
}
