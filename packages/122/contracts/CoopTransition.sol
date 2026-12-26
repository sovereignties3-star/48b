// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";

/**
 * @title CoopTransition
 * @dev Manages the transition process for corporations to become Employee-Owned Cooperatives (EOCs),
 *      including eligibility checks and debt neutralization benefits.
 */
contract CoopTransition is Ownable {
    using SafeMath for uint256;

    // Events
    event CorporationTransitionedToEOC(address indexed corporationAddress, uint256 transitionTimestamp);
    event DebtNeutralizationApproved(address indexed corporationAddress, uint256 amount);

    // Struct to hold corporation data
    struct Corporation {
        bool isEssential; // Not directly used in this contract but could be relevant for broader context
        bool transitionedToEOC;
        uint256 financialRecordYears;
        uint256 employeeParticipationPercentage;
        uint256 debtNeutralizationAmount;
        address treasuryAddress; // Address of the Treasury for debt neutralization
    }

    // Mapping from corporation address to its data
    mapping(address => Corporation) public corporations;

    // Address of the Treasury, set by the owner (e.g., Secretary of Treasury)
    address public treasury;

    // Minimum years of financial records required
    uint256 public constant MIN_FINANCIAL_RECORD_YEARS = 3;
    // Minimum employee participation percentage required for transition
    uint256 public constant MIN_EMPLOYEE_PARTICIPATION_PERCENTAGE = 80;

    // Modifiers
    modifier onlyTreasury() {
        require(msg.sender == treasury, "CoopTransition: Caller is not the Treasury");
        _;
    }

    modifier notTransitioned(address _corporationAddress) {
        require(!corporations[_corporationAddress].transitionedToEOC, "CoopTransition: Corporation has already transitioned");
        _;
    }

    /**
     * @dev Sets the Treasury address. Can only be called by the owner.
     * @param _treasury The address of the Treasury.
     */
    function setTreasury(address _treasury) public onlyOwner {
        treasury = _treasury;
    }

    /**
     * @dev Registers a corporation and its initial data.
     *      This function is intended to be called by an authorized entity (e.g., Treasury)
     *      to pre-register corporations that meet initial criteria.
     * @param _corporationAddress The address of the corporation.
     * @param _financialRecordYears The number of fiscal years for which financial records are available.
     * @param _employeeParticipationPercentage The percentage of employees eligible for EOC membership.
     * @param _isEssential Flag indicating if the corporation is deemed 'Essential'.
     */
    function registerCorporation(
        address _corporationAddress,
        uint256 _financialRecordYears,
        uint256 _employeeParticipationPercentage,
        bool _isEssential
    ) public onlyTreasury {
        require(_corporationAddress != address(0), "CoopTransition: Invalid corporation address");
        require(_financialRecordYears >= MIN_FINANCIAL_RECORD_YEARS, "CoopTransition: Insufficient financial record years");
        require(_employeeParticipationPercentage >= MIN_EMPLOYEE_PARTICIPATION_PERCENTAGE, "CoopTransition: Insufficient employee participation");

        corporations[_corporationAddress] = Corporation({
            isEssential: _isEssential,
            transitionedToEOC: false,
            financialRecordYears: _financialRecordYears,
            employeeParticipationPercentage: _employeeParticipationPercentage,
            debtNeutralizationAmount: 0, // Will be set upon successful transition
            treasuryAddress: treasury // Store treasury address for potential future interactions
        });
    }

    /**
     * @dev Initiates the transition of a registered corporation to an Employee-Owned Cooperative (EOC).
     *      This function should be called after the corporation has met all EOC formation requirements
     *      and is ready to be recognized as an EOC.
     *      The debt neutralization amount is determined by external logic (e.g., Treasury contract)
     *      and passed as an argument.
     * @param _corporationAddress The address of the corporation transitioning to EOC.
     * @param _debtNeutralizationAmount The amount of debt to be neutralized as part of the transition.
     */
    function transitionToEOC(address _corporationAddress, uint256 _debtNeutralizationAmount) public onlyTreasury notTransitioned(_corporationAddress) {
        Corporation storage corp = corporations[_corporationAddress];
        require(corp.financialRecordYears >= MIN_FINANCIAL_RECORD_YEARS, "CoopTransition: Insufficient financial record years");
        require(corp.employeeParticipationPercentage >= MIN_EMPLOYEE_PARTICIPATION_PERCENTAGE, "CoopTransition: Insufficient employee participation");
        // Additional checks for EOC structure adherence would typically be performed by an external auditor or the Treasury itself.
        // For this contract, we assume these checks have been passed if this function is called.

        corp.transitionedToEOC = true;
        corp.debtNeutralizationAmount = _debtNeutralizationAmount;

        emit CorporationTransitionedToEOC(_corporationAddress, block.timestamp);
    }

    /**
     * @dev Approves the debt neutralization for a transitioned EOC.
     *      This function should be called by the Treasury to confirm and finalize the debt neutralization.
     * @param _corporationAddress The address of the EOC whose debt is to be neutralized.
     */
    function approveDebtNeutralization(address _corporationAddress) public onlyTreasury {
        require(corporations[_corporationAddress].transitionedToEOC, "CoopTransition: Corporation has not transitioned to EOC");
        require(corporations[_corporationAddress].debtNeutralizationAmount > 0, "CoopTransition: No debt neutralization amount set");

        // In a real-world scenario, this would trigger an actual transfer of funds or assets
        // from the Treasury to the EOC or its designated agent to neutralize the debt.
        // For this example, we simply emit an event.
        emit DebtNeutralizationApproved(_corporationAddress, corporations[_corporationAddress].debtNeutralizationAmount);

        // Optionally, reset the neutralization amount or mark it as processed if needed.
        // corporations[_corporationAddress].debtNeutralizationAmount = 0;
    }

    /**
     * @dev Retrieves the data for a specific corporation.
     * @param _corporationAddress The address of the corporation.
     * @return Corporation data including transition status, financial records years, employee participation, and debt neutralization amount.
     */
    function getCorporationData(address _corporationAddress) public view returns (
        bool transitionedToEOC,
        uint256 financialRecordYears,
        uint256 employeeParticipationPercentage,
        uint256 debtNeutralizationAmount,
        bool isEssential
    ) {
        Corporation storage corp = corporations[_corporationAddress];
        return (
            corp.transitionedToEOC,
            corp.financialRecordYears,
            corp.employeeParticipationPercentage,
            corp.debtNeutralizationAmount,
            corp.isEssential
        );
    }
}