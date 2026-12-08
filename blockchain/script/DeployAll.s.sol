// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Script} from "forge-std/Script.sol";
import {console2} from "forge-std/console2.sol";
import {SalaryStream} from "../src/SalaryStream.sol";
import {StreamClaim} from "../src/StreamClaim.sol";
import {Aevum} from "../src/Aevum.sol";

/// @notice Deploy SalaryStream + StreamClaim on Aevum tUSD8.
contract DeployAll is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(pk);
        SalaryStream streams = new SalaryStream(Aevum.TUSD8);
        StreamClaim claims = new StreamClaim(address(streams), Aevum.TUSD8);
        vm.stopBroadcast();
        console2.log("SalaryStream", address(streams));
        console2.log("StreamClaim", address(claims));
        console2.log("token", Aevum.TUSD8);
    }
}
