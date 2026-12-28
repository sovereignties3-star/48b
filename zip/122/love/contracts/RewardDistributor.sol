// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @dev Interface for the ERC20 standard as defined in the EIP.
 */
interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

/**
 * @dev Contract module that helps prevent reentrant calls to a function.
 */
abstract contract ReentrancyGuard {
    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;
    uint256 private _status;

    constructor() {
        _status = _NOT_ENTERED;
    }

    modifier nonReentrant() {
        require(_status != _ENTERED, "ReentrancyGuard: reentrant call");
        _status = _ENTERED;
        _;
        _status = _NOT_ENTERED;
    }
}

/**
 * @title RewardDistributor
 * @notice Autonomous Smart Contract for distributing financial rewards and performance bonuses.
 * @dev Aligns with the "Open Standards" and "Technical Truth" directives. 
 * Replaces punitive mandates with an incentive-based Plug-and-Play SDK integration model.
 */
contract RewardDistributor is ReentrancyGuard {
    
    // --- State Variables ---

    IERC20 public immutable liquidityPoolToken;
    
    // The autonomous system (Technical Truth) that verifies ZKP/mTLS handshakes.
    // Replaces the human "Hub Administrator" to remove political/bureaucratic failure points.
    address public technicalTruthEngine;

    uint256 public earlyAdopterRewardAmount;
    uint256 public totalRewardsDistributed;

    struct Partner {
        bool isIntegrated;
        uint256 integrationTimestamp;
        uint256 performanceScore;
        uint256 totalRewardsClaimed;
    }

    // Tracks partners who have voluntarily integrated via the Plug-and-Play SDK
    mapping(address => Partner) public partners;

    // --- Events ---

    event PartnerIntegrated(address indexed partner, uint256 timestamp);
    event RewardIssued(address indexed partner, uint256 amount, string rewardType);
    event TechnicalTruthEngineUpdated(address indexed oldEngine, address indexed newEngine);
    event RewardAmountUpdated(uint256 newAmount);

    // --- Errors ---

    error Unauthorized(address caller);
    error AlreadyIntegrated(address partner);
    error NotIntegrated(address partner);
    error InsufficientPoolBalance(uint256 requested, uint256 available);

    // --- Modifiers ---

    /**
     * @dev Ensures only the automated Technical Truth engine can trigger state changes.
     */
    modifier onlyTechnicalTruth() {
        if (msg.sender != technicalTruthEngine) {
            revert Unauthorized(msg.sender);
        }
        _;
    }

    // --- Constructor ---

    /**
     * @param _liquidityPoolToken Address of the token representing the liquidity pool.
     * @param _technicalTruthEngine Address of the autonomous verification contract.
     * @param _earlyAdopterRewardAmount Base reward for voluntary SDK integration.
     */
    constructor(
        address _liquidityPoolToken,
        address _technicalTruthEngine,
        uint256 _earlyAdopterRewardAmount
    ) {
        require(_liquidityPoolToken != address(0), "Invalid token address");
        require(_technicalTruthEngine != address(0), "Invalid engine address");
        
        liquidityPoolToken = IERC20(_liquidityPoolToken);
        technicalTruthEngine = _technicalTruthEngine;
        earlyAdopterRewardAmount = _earlyAdopterRewardAmount;
    }

    // --- Core Functions ---

    /**
     * @notice Registers a new partner who has voluntarily integrated the Plug-and-Play SDK.
     * @dev Triggered automatically by the Technical Truth engine upon successful ZKP verification.
     * Supports the "Rolling Sync" by allowing continuous, voluntary onboarding.
     * @param _partner The address of the integrating institution or application.
     */
    function integratePartner(address _partner) external onlyTechnicalTruth nonReentrant {
        if (partners[_partner].isIntegrated) {
            revert AlreadyIntegrated(_partner);
        }

        partners[_partner] = Partner({
            isIntegrated: true,
            integrationTimestamp: block.timestamp,
            performanceScore: 0,
            totalRewardsClaimed: 0
        });

        emit PartnerIntegrated(_partner, block.timestamp);

        // Automatically issue the early adopter reward
        _distributeReward(_partner, earlyAdopterRewardAmount, "Early Adopter Bonus");
    }

    /**
     * @notice Issues a performance bonus based on transaction speed and volume metrics.
     * @dev Replaces "Executive Supremacy" with mathematical incentives.
     * @param _partner The address of the integrated partner.
     * @param _bonusAmount The calculated bonus amount based on network contribution.
     */
    function issuePerformanceBonus(address _partner, uint256 _bonusAmount) external onlyTechnicalTruth nonReentrant {
        if (!partners[_partner].isIntegrated) {
            revert NotIntegrated(_partner);
        }

        partners[_partner].performanceScore += 1; // Increment performance metric
        _distributeReward(_partner, _bonusAmount, "Performance Bonus");
    }

    /**
     * @notice Internal function to handle the safe transfer of rewards.
     * @param _to The recipient address.
     * @param _amount The amount of tokens to transfer.
     * @param _rewardType String description of the reward for event logging.
     */
    function _distributeReward(address _to, uint256 _amount, string memory _rewardType) internal {
        uint256 currentBalance = liquidityPoolToken.balanceOf(address(this));
        if (currentBalance < _amount) {
            revert InsufficientPoolBalance(_amount, currentBalance);
        }

        partners[_to].totalRewardsClaimed += _amount;
        totalRewardsDistributed += _amount;

        emit RewardIssued(_to, _amount, _rewardType);

        // Transfer tokens from the liquidity pool to the partner
        bool success = liquidityPoolToken.transfer(_to, _amount);
        require(success, "Token transfer failed");
    }

    // --- Administrative / Rolling Beta Functions ---

    /**
     * @notice Updates the Technical Truth engine address.
     * @dev Allows the system to evolve through Rolling Betas without hard forks.
     * @param _newEngine The address of the upgraded autonomous verification contract.
     */
    function updateTechnicalTruthEngine(address _newEngine) external onlyTechnicalTruth {
        require(_newEngine != address(0), "Invalid engine address");
        address oldEngine = technicalTruthEngine;
        technicalTruthEngine = _newEngine;
        
        emit TechnicalTruthEngineUpdated(oldEngine, _newEngine);
    }

    /**
     * @notice Adjusts the early adopter reward amount based on network maturity.
     * @param _newAmount The new reward amount.
     */
    function updateEarlyAdopterReward(uint256 _newAmount) external onlyTechnicalTruth {
        earlyAdopterRewardAmount = _newAmount;
        emit RewardAmountUpdated(_newAmount);
    }
}