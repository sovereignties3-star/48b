// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title IDebtRegistry
 * @notice Interface for a trusted external contract that verifies the authenticity
 * and details of a debt before it can be refinanced. This separates the
 * verification logic from the financial execution logic.
 */
interface IDebtRegistry {
    /**
     * @notice Checks if a debt has been verified and is eligible for refinancing.
     * @param debtId The unique identifier of the debt.
     * @return True if the debt is verified, false otherwise.
     */
    function isDebtVerified(bytes32 debtId) external view returns (bool);
}

/**
 * @title RefinancingEngine
 * @author AI Programmer
 * @notice This contract serves as an Automated Refinancing Engine. It uses funds
 * from a Prosperity Bond to purchase qualifying debts from lenders and refinance
 * them for citizens at a 0% interest rate. This transforms a potentially
 * adversarial debt-zeroing event into a cooperative, voluntary refinancing
 * opportunity, preserving financial stability while alleviating citizen debt burdens.
 * It achieves the goal of a "net-zero" interest burden for the citizen without
 * the legal and economic disruption of outright debt cancellation.
 */
contract RefinancingEngine is Ownable, ReentrancyGuard {

    // --- State Variables ---

    IERC20 public immutable prosperityBondToken;
    IDebtRegistry public debtRegistry;

    struct Debt {
        address originalLender;
        address borrower;
        uint256 principal;
        uint256 amountRepaid;
        uint256 refinanceTimestamp;
        bool isCleared;
    }

    // Mapping from the unique identifier of the original debt to its refinanced state
    mapping(bytes32 => Debt) public refinancedDebts;

    // --- Events ---

    /**
     * @notice Emitted when a debt is successfully purchased and refinanced.
     * @param debtId The unique identifier for the debt.
     * @param lender The original lender whose debt was purchased.
     * @param borrower The citizen whose debt is now held by the engine.
     * @param principal The amount of the debt purchased.
     */
    event DebtRefinanced(
        bytes32 indexed debtId,
        address indexed lender,
        address indexed borrower,
        uint256 principal
    );

    /**
     * @notice Emitted when a borrower makes a repayment.
     * @param debtId The unique identifier for the debt being repaid.
     * @param borrower The citizen making the repayment.
     * @param amount The amount repaid in this transaction.
     * @param newPrincipalOwed The remaining principal after this repayment.
     */
    event RepaymentMade(
        bytes32 indexed debtId,
        address indexed borrower,
        uint256 amount,
        uint256 newPrincipalOwed
    );

    /**
     * @notice Emitted when a debt is fully paid off.
     * @param debtId The unique identifier for the cleared debt.
     * @param borrower The citizen who cleared their debt.
     */
    event DebtCleared(bytes32 indexed debtId, address indexed borrower);

    // --- Modifiers ---

    modifier onlyDebtRegistry() {
        require(msg.sender == address(debtRegistry), "RefinancingEngine: Caller is not the Debt Registry");
        _;
    }

    // --- Constructor ---

    /**
     * @notice Initializes the Refinancing Engine.
     * @param _prosperityBondTokenAddress The address of the ERC20 token representing the Prosperity Bond.
     * @param _debtRegistryAddress The address of the trusted contract that verifies debt authenticity.
     */
    constructor(address _prosperityBondTokenAddress, address _debtRegistryAddress) Ownable(msg.sender) {
        require(_prosperityBondTokenAddress != address(0), "RefinancingEngine: Invalid token address");
        require(_debtRegistryAddress != address(0), "RefinancingEngine: Invalid registry address");
        prosperityBondToken = IERC20(_prosperityBondTokenAddress);
        debtRegistry = IDebtRegistry(_debtRegistryAddress);
    }

    // --- Core Logic ---

    /**
     * @notice Purchases and refinances a verified debt.
     * @dev This function should only be callable by the trusted DebtRegistry contract.
     * The engine must have a sufficient balance of Prosperity Bond tokens to execute.
     * @param debtId A unique identifier for the original debt.
     * @param lender The address of the original creditor.
     * @param borrower The address of the debtor.
     * @param principal The outstanding principal amount of the debt.
     */
    function refinanceDebt(
        bytes32 debtId,
        address lender,
        address borrower,
        uint256 principal
    ) external nonReentrant onlyDebtRegistry {
        require(debtId != bytes32(0), "RefinancingEngine: Invalid debtId");
        require(lender != address(0) && borrower != address(0), "RefinancingEngine: Invalid addresses");
        require(principal > 0, "RefinancingEngine: Principal must be greater than zero");
        require(refinancedDebts[debtId].refinanceTimestamp == 0, "RefinancingEngine: Debt already refinanced");
        require(debtRegistry.isDebtVerified(debtId), "RefinancingEngine: Debt not verified by registry");

        // Check for sufficient funds
        uint256 contractBalance = prosperityBondToken.balanceOf(address(this));
        require(contractBalance >= principal, "RefinancingEngine: Insufficient Prosperity Bond funds");

        // Pay the original lender, turning their illiquid loan into a liquid asset
        bool success = prosperityBondToken.transfer(lender, principal);
        require(success, "RefinancingEngine: Token transfer to lender failed");

        // Record the new 0% interest debt internally
        refinancedDebts[debtId] = Debt({
            originalLender: lender,
            borrower: borrower,
            principal: principal,
            amountRepaid: 0,
            refinanceTimestamp: block.timestamp,
            isCleared: false
        });

        emit DebtRefinanced(debtId, lender, borrower, principal);
    }

    /**
     * @notice Allows a borrower to make a repayment on their refinanced debt.
     * @dev The borrower must first approve this contract to spend their tokens.
     * Repayments are made using the same Prosperity Bond token.
     * @param debtId The identifier of the debt to repay.
     * @param amount The amount to repay.
     */
    function makeRepayment(bytes32 debtId, uint256 amount) external nonReentrant {
        Debt storage debt = refinancedDebts[debtId];
        require(debt.borrower == msg.sender, "RefinancingEngine: Caller is not the borrower for this debt");
        require(!debt.isCleared, "RefinancingEngine: Debt is already cleared");
        require(amount > 0, "RefinancingEngine: Repayment amount must be positive");

        uint256 outstanding = debt.principal - debt.amountRepaid;
        uint256 paymentAmount = amount > outstanding ? outstanding : amount;

        // Transfer repayment funds from borrower to this contract
        bool success = prosperityBondToken.transferFrom(msg.sender, address(this), paymentAmount);
        require(success, "RefinancingEngine: Repayment token transfer failed");

        debt.amountRepaid += paymentAmount;
        uint256 newPrincipalOwed = debt.principal - debt.amountRepaid;

        emit RepaymentMade(debtId, msg.sender, paymentAmount, newPrincipalOwed);

        if (newPrincipalOwed == 0) {
            debt.isCleared = true;
            emit DebtCleared(debtId, msg.sender);
        }
    }

    // --- Administrative Functions ---

    /**
     * @notice Allows the owner to update the trusted Debt Registry contract address.
     * @param newRegistryAddress The address of the new Debt Registry.
     */
    function setDebtRegistry(address newRegistryAddress) external onlyOwner {
        require(newRegistryAddress != address(0), "RefinancingEngine: Invalid new registry address");
        debtRegistry = IDebtRegistry(newRegistryAddress);
    }

    /**
     * @notice Allows the owner to withdraw accumulated repaid funds or surplus capital.
     * @dev This is crucial for recycling capital back into the system or for treasury management.
     * @param to The address to receive the funds.
     * @param amount The amount of Prosperity Bond tokens to withdraw.
     */
    function withdrawProsperityBonds(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "RefinancingEngine: Invalid recipient address");
        uint256 balance = prosperityBondToken.balanceOf(address(this));
        require(amount <= balance, "RefinancingEngine: Withdraw amount exceeds balance");
        
        bool success = prosperityBondToken.transfer(to, amount);
        require(success, "RefinancingEngine: Withdrawal transfer failed");
    }

    // --- View Functions ---

    /**
     * @notice Retrieves the details of a refinanced debt.
     * @param debtId The unique identifier of the debt.
     * @return A tuple containing the debt's details.
     */
    function getDebtDetails(bytes32 debtId) external view returns (Debt memory) {
        return refinancedDebts[debtId];
    }

    /**
     * @notice Calculates the outstanding principal for a given debt.
     * @param debtId The unique identifier of the debt.
     * @return The remaining amount owed.
     */
    function getOutstandingPrincipal(bytes32 debtId) external view returns (uint256) {
        Debt storage debt = refinancedDebts[debtId];
        if (debt.refinanceTimestamp == 0) { // Check if the debt exists
            return 0;
        }
        return debt.principal - debt.amountRepaid;
    }
}