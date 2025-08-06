// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

contract SecureLeaderboard is AccessControl, ReentrancyGuard {
    bytes32 public constant SCORE_UPDATER_ROLE = keccak256("SCORE_UPDATER_ROLE");

    struct Player {
        uint128 score;
        uint64 lastUpdateTime;
    }

    mapping(address => Player) public players;
    address[] public playerList;
    mapping(address => bool) private playerExists;

    event ScoreUpdated(address indexed player, uint256 newScore);

    constructor(address initialUpdater) {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(SCORE_UPDATER_ROLE, initialUpdater);
    }

    modifier onlyScoreUpdater() {
        require(hasRole(SCORE_UPDATER_ROLE, msg.sender), "Caller is not a score updater");
        _;
    }

    function updateScore(address _player, uint128 _newScore) external onlyScoreUpdater nonReentrant {
        require(_player != address(0), "Invalid player address");

        Player storage player = players[_player];
        
        if (_newScore > player.score) {
            player.score = _newScore;
            player.lastUpdateTime = uint64(block.timestamp);

            if (!playerExists[_player]) {
                playerList.push(_player);
                playerExists[_player] = true;
            }

            emit ScoreUpdated(_player, _newScore);
        }
    }

    function getPlayerScore(address _player) public view returns (uint128) {
        return players[_player].score;
    }

    function getPlayerCount() public view returns (uint256) {
        return playerList.length;
    }
}