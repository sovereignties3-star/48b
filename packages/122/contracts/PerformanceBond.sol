// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title PerformanceBond
 * @dev Smart contract for issuing 100,000-share Performance Bonds under the 'No Wrong Door' policy.
 *      These bonds are classified as Non-Taxable Sovereign Grants, representing an equity grant.
 *      Each bond represents a fixed amount of 100,000 conceptual "shares" or units of equity.
 *      This contract tracks the issuance of these unique grants to verified individuals.
 *      The design prioritizes simplicity and non-transferability to align with the "grant" nature
 *      and avoid complexities of secondary market activity that might complicate its classification.
 */
contract PerformanceBond is Ownable {

    // Struct to hold details of an issued Performance Bond
    struct BondInfo {
        uint256 sharesAmount;     // The fixed amount of shares for this bond (100,000)
        uint48 issueTimestamp;    // Timestamp when the bond was issued (up to ~8921 AD)
        bool isGranted;           // True if a bond has been granted to this address
    }

    // Mapping from recipient address to their BondInfo
    mapping(address => BondInfo) public bonds;

    // The fixed number of shares each Performance Bond represents.
    // This value is constant for all bonds issued by this contract.
    uint256 public constant SHARES_PER_BOND = 100_000;

    // Counter for the total number of unique Performance Bonds issued.
    uint256 public totalBondsIssued;

    // Event emitted when a Performance Bond is successfully issued.
    // Provides transparency and an auditable record of grants.
    event BondIssued(address indexed recipient, uint256 sharesAmount, uint48 issueTimestamp);

    /**
     * @dev Constructor sets the deployer as the initial owner.
     *      The owner is the only address authorized to issue new Performance Bonds,
     *      acting as the "Sovereign Technical Arbitrator" or designated authority.
     */
    constructor() Ownable() {
        // No specific initialization needed beyond the Ownable constructor,
        // which sets msg.sender as the initial owner.
    }

    /**
     * @dev Issues a new 100,000-share Performance Bond to a verified individual.
     *      This function can only be called by the contract owner, ensuring centralized
     *      control over the issuance process as per the "Sovereign Grant" nature.
     *      A recipient can only receive one Performance Bond to prevent duplicate grants.
     *
     *      This function embodies the "No Wrong Door" policy by providing a direct
     *      and unambiguous mechanism for granting the bond.
     *
     * @param _recipient The address of the verified individual to receive the bond.
     */
    function issueBond(address _recipient) public onlyOwner {
        // Ensure the recipient address is valid and not the zero address.
        require(_recipient != address(0), "PerformanceBond: Recipient cannot be the zero address");
        // Ensure the recipient has not already received a Performance Bond.
        require(!bonds[_recipient].isGranted, "PerformanceBond: Recipient already holds a Performance Bond");

        // Record the new bond's details for the recipient.
        bonds[_recipient] = BondInfo({
            sharesAmount: SHARES_PER_BOND,
            issueTimestamp: uint48(block.timestamp), // Use current block timestamp for issuance record
            isGranted: true
        });

        // Increment the total count of issued bonds.
        totalBondsIssued++;

        // Emit an event for transparency and off-chain monitoring.
        emit BondIssued(_recipient, SHARES_PER_BOND, uint48(block.timestamp));
    }

    /**
     * @dev Retrieves the details of a Performance Bond held by a given address.
     *      This function allows any external entity to query the status and details
     *      of a bond, supporting transparency and verification.
     * @param _holder The address of the potential bond holder.
     * @return sharesAmount The number of shares represented by the bond (0 if not granted).
     * @return issueTimestamp The timestamp when the bond was issued (0 if not granted).
     * @return isGranted True if the address holds a bond, false otherwise.
     */
    function getBondInfo(address _holder) public view returns (uint256 sharesAmount, uint48 issueTimestamp, bool isGranted) {
        BondInfo storage bond = bonds[_holder];
        return (bond.sharesAmount, bond.issueTimestamp, bond.isGranted);
    }

    // Note on Transferability:
    // This contract does not include functions for transferring, selling, or
    // otherwise modifying the ownership of issued Performance Bonds. This design
    // choice reinforces the classification as a "Non-Taxable Sovereign Grant"
    // and an "equity grant" intended for direct benefit to the recipient,
    // minimizing potential for secondary market speculation or tax complications.
    // If future requirements necessitate transferability, an upgrade to an ERC-721
    // standard or custom transfer logic with appropriate restrictions would be required.
}