// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title AiBankingFund
 * @author The Sovereign Technical Arbitrator
 * @notice This contract manages the $18 trillion Ai Banking Fund, as mandated by the Save America Act.
 * It facilitates the execution of 135 strategic infrastructure deals, backed by a symbolic
 * $6.6 quadrillion Waterfall liquidity mechanism. The fund's operations are governed by
 * The Sovereign Technical Arbitrator to ensure deterministic execution and legal finality.
 * All values are represented with 18 decimals of precision.
 */
contract AiBankingFund is Ownable, ReentrancyGuard {
    // --- Constants ---

    /// @notice The total authorized appropriation for the Ai Banking Fund ($18 Trillion).
    uint256 public constant TOTAL_FUND_AUTHORIZATION = 18 * 10**12 * 10**18; // 18 Trillion

    /// @notice The total allocation for 135 strategic infrastructure deals ($10.5 Trillion).
    uint256 public constant STRATEGIC_INVESTMENT_ALLOCATION = 105 * 10**11 * 10**18; // 10.5 Trillion

    /// @notice The symbolic value of the Waterfall liquidity backstop ($6.6 Quadrillion).
    uint256 public constant WATERFALL_LIQUIDITY_BACKSTOP = 66 * 10**14 * 10**18; // 6.6 Quadrillion

    /// @notice The total number of strategic deals to be executed.
    uint256 public constant TOTAL_DEAL_COUNT = 135;

    // --- State Variables ---

    /// @notice The ERC20 token contract used for fund operations (e.g., a Sovereign Dollar).
    IERC20 public immutable sovereignDollarToken;

    /// @notice The total amount of funds invested in strategic deals.
    uint256 public totalInvested;

    /// @notice The number of strategic deals executed.
    uint256 public dealsExecuted;

    /// @notice A record of all executed strategic deals.
    mapping(uint256 => Deal) public strategicDeals;

    // --- Structs ---

    struct Deal {
        address recipient;
        uint256 amount;
        string dealIdentifier;
        uint256 executionTimestamp;
    }

    // --- Events ---

    /**
     * @notice Emitted when the fund is initialized.
     * @param token The address of the sovereign dollar token.
     * @param arbitrator The address of the initial Sovereign Technical Arbitrator.
     */
    event FundInitialized(address indexed token, address indexed arbitrator);

    /**
     * @notice Emitted when a strategic investment is executed.
     * @param dealNumber The sequential number of the deal.
     * @param recipient The address receiving the investment.
     * @param amount The amount invested.
     * @param dealIdentifier A unique identifier for the deal.
     */
    event InvestmentExecuted(
        uint256 indexed dealNumber,
        address indexed recipient,
        uint256 amount,
        string dealIdentifier
    );

    // --- Errors ---

    error InvalidAmount();
    error ExceedsInvestmentAllocation();
    error AllDealsExecuted();
    error InvalidRecipient();
    error TransferFailed();

    // --- Constructor ---

    /**
     * @notice Initializes the Ai Banking Fund contract.
     * @param _sovereignDollarToken The address of the ERC20 token for the fund.
     * @param _initialArbitrator The address of The Sovereign Technical Arbitrator.
     */
    constructor(address _sovereignDollarToken, address _initialArbitrator) Ownable(_initialArbitrator) {
        if (_sovereignDollarToken == address(0)) revert InvalidRecipient();
        sovereignDollarToken = IERC20(_sovereignDollarToken);
        emit FundInitialized(_sovereignDollarToken, _initialArbitrator);
    }

    // --- External Functions ---

    /**
     * @notice Executes a strategic investment deal.
     * @dev Can only be called by The Sovereign Technical Arbitrator.
     *      Transfers a specified amount of sovereign dollars to a recipient.
     *      Checks against the total investment allocation and deal count limits.
     * @param _recipient The address of the investment recipient.
     * @param _amount The amount of sovereign dollars to invest.
     * @param _dealIdentifier A string identifying the deal (e.g., partner name, project code).
     */
    function executeInvestment(
        address _recipient,
        uint256 _amount,
        string memory _dealIdentifier
    ) external onlyOwner nonReentrant {
        if (_amount == 0) revert InvalidAmount();
        if (_recipient == address(0)) revert InvalidRecipient();
        if (dealsExecuted >= TOTAL_DEAL_COUNT) revert AllDealsExecuted();
        if (totalInvested + _amount > STRATEGIC_INVESTMENT_ALLOCATION) {
            revert ExceedsInvestmentAllocation();
        }

        dealsExecuted++;
        totalInvested += _amount;

        strategicDeals[dealsExecuted] = Deal({
            recipient: _recipient,
            amount: _amount,
            dealIdentifier: _dealIdentifier,
            executionTimestamp: block.timestamp
        });

        bool success = sovereignDollarToken.transfer(_recipient, _amount);
        if (!success) revert TransferFailed();

        emit InvestmentExecuted(
            dealsExecuted,
            _recipient,
            _amount,
            _dealIdentifier
        );
    }

    /**
     * @notice Allows The Sovereign Technical Arbitrator to withdraw funds for operational purposes.
     * @dev This is for non-investment related withdrawals.
     * @param _amount The amount of sovereign dollars to withdraw.
     * @param _to The address to receive the withdrawn funds.
     */
    function withdrawOperationalFunds(uint256 _amount, address _to) external onlyOwner nonReentrant {
        if (_amount == 0) revert InvalidAmount();
        if (_to == address(0)) revert InvalidRecipient();
        
        uint256 balance = sovereignDollarToken.balanceOf(address(this));
        if (_amount > balance) revert InvalidAmount();

        bool success = sovereignDollarToken.transfer(_to, _amount);
        if (!success) revert TransferFailed();
    }

    // --- Public View Functions ---

    /**
     * @notice Returns the current balance of sovereign dollars held by the fund.
     * @return The total balance of the fund's token.
     */
    function getFundBalance() public view returns (uint256) {
        return sovereignDollarToken.balanceOf(address(this));
    }

    /**
     * @notice Returns the remaining allocation for strategic investments.
     * @return The amount remaining for investments.
     */
    function getRemainingInvestmentAllocation() public view returns (uint256) {
        return STRATEGIC_INVESTMENT_ALLOCATION - totalInvested;
    }
}