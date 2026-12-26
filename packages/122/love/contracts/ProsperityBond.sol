// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title ProsperityBond
 * @dev Smart contract representing the $7.5T Prosperity Bond.
 *      Manages the allocation of funds for debt refinancing, aiming to drop interest rates to 0% for citizens.
 *      This contract simulates the commitment of funds from the bond to buy out existing debts.
 *      It assumes an external mechanism for actual token transfers to original creditors and debt ownership transfer.
 */
contract ProsperityBond {
    address public immutable owner; // The deployer or an authorized entity
    uint256 public totalBondValue; // Represents the current total capital committed to the bond (liquid + illiquid assets)
    uint256 public availableFunds; // Funds currently liquid and available for refinancing

    uint256 public refinancedDebtAmount; // Total amount of debt refinanced by the bond so far

    // Mapping to track the total amount of debt refinanced for each debtor
    mapping(address => uint256) public debtorRefinancedAmounts;

    // Events to log important actions
    event BondInitialized(address indexed _owner, uint256 _initialValue);
    event FundsDeposited(address indexed _depositor, uint256 _amount);
    event DebtRefinanced(address indexed _debtor, uint252 _amount, address indexed _originalCreditor);
    event FundsWithdrawn(address indexed _recipient, uint256 _amount);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }

    /**
     * @dev Constructor to initialize the Prosperity Bond.
     * @param _initialBondValue The initial conceptual value of the bond.
     *                          In a real scenario, this would be backed by actual stablecoins or assets
     *                          transferred to this contract. For this conceptual contract, it's an internal counter.
     */
    constructor(uint256 _initialBondValue) {
        require(_initialBondValue > 0, "Initial bond value must be greater than zero");
        owner = msg.sender;
        totalBondValue = _initialBondValue;
        availableFunds = _initialBondValue; // Initially, all bond value is liquid and available
        emit BondInitialized(owner, _initialBondValue);
    }

    /**
     * @dev Allows the owner to deposit additional funds into the bond.
     *      These funds increase both the `availableFunds` and the `totalBondValue`.
     *      In a real system, this would involve transferring actual tokens (e.g., ERC-20 stablecoins)
     *      to this contract's address, and then calling this function to update the internal state.
     *      For this conceptual contract, we're just increasing the internal counters.
     * @param _amount The amount of funds to deposit.
     */
    function depositFunds(uint256 _amount) public onlyOwner {
        require(_amount > 0, "Deposit amount must be greater than zero");
        availableFunds += _amount;
        totalBondValue += _amount; // Total bond value increases with new capital injection
        emit FundsDeposited(msg.sender, _amount);
    }

    /**
     * @dev Refinances a debt by allocating funds from the bond.
     *      This function simulates the bond "buying" the debt from an original creditor
     *      and effectively setting the interest rate to 0% for the debtor.
     *      The actual transfer of funds to the original creditor (e.g., via an ERC-20 `transfer` call)
     *      and the formal transfer of debt ownership would happen off-chain or via
     *      an external mechanism that interacts with this contract. This function primarily
     *      manages the bond's internal fund allocation.
     * @param _debtor The address of the citizen whose debt is being refinanced.
     * @param _amount The amount of debt to be refinanced.
     * @param _originalCreditor The address of the original creditor who would receive the funds
     *                          in a real-world scenario.
     */
    function refinanceDebt(address _debtor, uint256 _amount, address _originalCreditor) public onlyOwner {
        require(_debtor != address(0), "Debtor address cannot be zero");
        require(_originalCreditor != address(0), "Original creditor address cannot be zero");
        require(_amount > 0, "Refinance amount must be greater than zero");
        require(availableFunds >= _amount, "Insufficient liquid funds in the bond to refinance this debt");

        // Deduct funds from available liquid capital.
        // The totalBondValue remains unchanged as the bond's assets merely shift from liquid funds to
        // the acquired debt (which is now an asset held by the bond).
        availableFunds -= _amount;
        refinancedDebtAmount += _amount;
        debtorRefinancedAmounts[_debtor] += _amount;

        emit DebtRefinanced(_debtor, _amount, _originalCreditor);
    }

    /**
     * @dev Allows the owner to withdraw funds from the bond.
     *      This could be for operational expenses, re-allocation, or in case of bond dissolution.
     *      This action reduces both the `availableFunds` and the `totalBondValue` of the bond.
     *      Should be used with extreme caution.
     * @param _amount The amount of funds to withdraw.
     * @param _recipient The address to send the withdrawn funds to.
     *                   In a real system, this would involve an actual token transfer.
     */
    function withdrawFunds(uint256 _amount, address _recipient) public onlyOwner {
        require(_amount > 0, "Withdrawal amount must be greater than zero");
        require(availableFunds >= _amount, "Insufficient available funds for withdrawal");
        require(_recipient != address(0), "Recipient address cannot be zero");

        availableFunds -= _amount;
        totalBondValue -= _amount; // Withdrawal reduces the overall capital of the bond

        // In a real scenario, this would be an actual token transfer:
        // IERC20(stablecoinAddress).transfer(_recipient, _amount);
        // For this conceptual contract, we just deduct from availableFunds.

        emit FundsWithdrawn(_recipient, _amount);
    }

    /**
     * @dev Returns the current amount of funds that are liquid and available for refinancing.
     */
    function getAvailableFunds() public view returns (uint256) {
        return availableFunds;
    }

    /**
     * @dev Returns the total amount of debt that has been refinanced by the bond.
     */
    function getRefinancedDebtAmount() public view returns (uint256) {
        return refinancedDebtAmount;
    }

    /**
     * @dev Returns the total amount of debt refinanced for a specific debtor.
     * @param _debtor The address of the debtor.
     */
    function getDebtorRefinancedAmount(address _debtor) public view returns (uint256) {
        return debtorRefinancedAmounts[_debtor];
    }
}