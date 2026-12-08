// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Script} from "forge-std/Script.sol";
import {console2} from "forge-std/console2.sol";
import {SalaryStream} from "../src/SalaryStream.sol";
import {Aevum} from "../src/Aevum.sol";

/// @notice Deploy SalaryStream wired to official tUSD8 on Aevum.
contract DeploySalaryStream is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(pk);
        SalaryStream streams = new SalaryStream(Aevum.TUSD8);
        vm.stopBroadcast();
        console2.log("SalaryStream", address(streams));
        console2.log("token", Aevum.TUSD8);
        console2.log("chainId", Aevum.CHAIN_ID);
    }
}
