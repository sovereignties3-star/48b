// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title RollingSync
 * @dev Smart contract managing the Rolling Beta phases for network integration.
 *      It tracks the health and stability of the network as new partners voluntarily join,
 *      transitioning through phases based on partner stability and adoption.
 *      This contract embodies the shift from "Monday Blackouts" to a "Rolling Sync" approach,
 *      allowing for gradual, proven scaling without forced mandates.
 */
contract RollingSync {

    // --- Enums ---

    /**
     * @dev Represents the different phases of the Rolling Beta.
     *      The system starts with a Pilot phase and scales up, proving the "Kinetic Buffer" works.
     */
    enum Phase {
        Pilot,          // Initial phase with a small, controlled group of willing partners.
        SmallBusiness,  // Expanding to a broader set of small businesses and early adopters.
        Regional,       // Scaling to regional integrations, demonstrating wider stability.
        National,       // Full national rollout, proving robust performance at scale.
        Complete        // All phases successfully completed, system is fully operational and stable.
    }

    /**
     * @dev Represents the integration status of a partner.
     *      Partners self-report their progress and stability.
     */
    enum PartnerStatus {
        Registered,     // Partner has expressed interest and registered their intent to join.
        Integrating,    // Partner is actively working on integrating with the system (e.g., SDK implementation).
        Active,         // Partner is integrated and actively participating in the network.
        Stable,         // Partner is integrated, active, and consistently reporting stable, optimal operation.
        Issue           // Partner is experiencing operational issues or requires attention.
    }

    // --- Structs ---

    /**
     * @dev Stores information about a registered partner.
     */
    struct PartnerInfo {
        uint256 registrationTime;       // Timestamp when the partner initially registered.
        PartnerStatus status;           // Current integration status of the partner.
        uint256 lastStatusUpdateTime;   // Timestamp of the last status update.
    }

    // --- State Variables ---

    address public owner; // The deployer or initial administrator of the contract.
                          // This role is primarily for initial setup and emergency,
                          // with the goal of automation driving most processes.

    Phase public currentPhase; // The current phase of the Rolling Beta.

    // Mapping from partner address to their detailed information.
    mapping(address => PartnerInfo) public partners;

    // Mapping to track the count of partners in each status.
    mapping(PartnerStatus => uint256) public partnerStatusCounts;

    // Mapping to define the minimum number of 'Stable' partners required to advance to the next phase.
    // These thresholds ensure the system proves its stability before scaling.
    mapping(Phase => uint256) public phaseThresholds;

    // --- Events ---

    /**
     * @dev Emitted when a new partner voluntarily registers to join the Rolling Beta.
     * @param partner The address of the newly registered partner.
     * @param timestamp The time of registration.
     */
    event PartnerRegistered(address indexed partner, uint256 timestamp);

    /**
     * @dev Emitted when a partner's integration status is updated.
     * @param partner The address of the partner whose status was updated.
     * @param oldStatus The previous status of the partner.
     * @param newStatus The new status of the partner.
     * @param timestamp The time of the status update.
     */
    event PartnerStatusUpdated(address indexed partner, PartnerStatus oldStatus, PartnerStatus newStatus, uint256 timestamp);

    /**
     * @dev Emitted when the Rolling Beta successfully advances to a new phase,
     *      indicating proven stability and readiness for broader adoption.
     * @param oldPhase The previous phase.
     * @param newPhase The new phase.
     * @param timestamp The time of the phase advancement.
     */
    event PhaseAdvanced(Phase oldPhase, Phase newPhase, uint256 timestamp);

    // --- Modifiers ---

    /**
     * @dev Throws if called by any account other than the contract owner.
     */
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }

    // --- Constructor ---

    /**
     * @dev Initializes the contract, setting the deployer as the owner
     *      and starting the Rolling Beta in the Pilot phase.
     *      Sets initial thresholds for phase advancement, which can be adjusted.
     */
    constructor() {
        owner = msg.sender;
        currentPhase = Phase.Pilot;

        // Set initial phase advancement thresholds. These are examples and can be tuned.
        // The goal is to ensure sufficient stability at each stage before progressing.
        phaseThresholds[Phase.Pilot] = 3;          // e.g., 3 stable partners to move from Pilot to SmallBusiness
        phaseThresholds[Phase.SmallBusiness] = 10; // e.g., 10 stable partners to move from SmallBusiness to Regional
        phaseThresholds[Phase.Regional] = 50;      // e.g., 50 stable partners to move from Regional to National
        phaseThresholds[Phase.National] = 100;     // e.g., 100 stable partners to move from National to Complete
        // No threshold for Phase.Complete as it's the final state.

        // Emit initial phase change to signify the start of the Pilot phase.
        emit PhaseAdvanced(Phase.Complete, Phase.Pilot, block.timestamp);
    }

    // --- External Functions ---

    /**
     * @dev Allows any entity to voluntarily register as a partner for the Rolling Beta.
     *      Partners can only register once and only if the system is not yet 'Complete'.
     */
    function registerPartner() external {
        require(partners[msg.sender].registrationTime == 0, "Partner already registered");
        require(currentPhase != Phase.Complete, "Registration closed: System is fully operational");

        partners[msg.sender] = PartnerInfo({
            registrationTime: block.timestamp,
            status: PartnerStatus.Registered,
            lastStatusUpdateTime: block.timestamp
        });
        partnerStatusCounts[PartnerStatus.Registered]++;

        emit PartnerRegistered(msg.sender, block.timestamp);
    }

    /**
     * @dev Allows a registered partner to update their own integration status.
     *      This self-reporting mechanism is key to the voluntary, trust-based system.
     * @param _newStatus The new status to set for the calling partner.
     */
    function updateMyStatus(PartnerStatus _newStatus) external {
        require(partners[msg.sender].registrationTime != 0, "Only registered partners can update status");
        require(_newStatus != PartnerStatus.Registered, "Cannot set status back to Registered via this function");

        PartnerStatus oldStatus = partners[msg.sender].status;
        require(oldStatus != _newStatus, "Status is already the same");

        // Update counts for old and new statuses
        if (partnerStatusCounts[oldStatus] > 0) {
            partnerStatusCounts[oldStatus]--;
        }
        partnerStatusCounts[_newStatus]++;

        partners[msg.sender].status = _newStatus;
        partners[msg.sender].lastStatusUpdateTime = block.timestamp;

        emit PartnerStatusUpdated(msg.sender, oldStatus, _newStatus, block.timestamp);

        // If a partner becomes stable, automatically check if the phase can advance.
        if (_newStatus == PartnerStatus.Stable) {
            _tryAdvancePhase();
        }
    }

    /**
     * @dev Allows the owner to manually update a partner's status.
     *      This can be used for oversight, intervention in case of issues, or
     *      to integrate with off-chain monitoring systems.
     * @param _partnerAddress The address of the partner to update.
     * @param _newStatus The new status to set for the partner.
     */
    function updatePartnerStatusByOwner(address _partnerAddress, PartnerStatus _newStatus) external onlyOwner {
        require(partners[_partnerAddress].registrationTime != 0, "Partner not registered");
        require(_newStatus != PartnerStatus.Registered, "Cannot set status back to Registered via this function");

        PartnerStatus oldStatus = partners[_partnerAddress].status;
        require(oldStatus != _newStatus, "Status is already the same");

        // Update counts for old and new statuses
        if (partnerStatusCounts[oldStatus] > 0) {
            partnerStatusCounts[oldStatus]--;
        }
        partnerStatusCounts[_newStatus]++;

        partners[_partnerAddress].status = _newStatus;
        partners[_partnerAddress].lastStatusUpdateTime = block.timestamp;

        emit PartnerStatusUpdated(_partnerAddress, oldStatus, _newStatus, block.timestamp);

        // If a partner becomes stable, automatically check if the phase can advance.
        if (_newStatus == PartnerStatus.Stable) {
            _tryAdvancePhase();
        }
    }

    /**
     * @dev Allows the owner to manually trigger an attempt to advance the phase.
     *      This provides an explicit override or manual trigger for phase transitions,
     *      in addition to automatic checks.
     */
    function advancePhaseByOwner() external onlyOwner {
        _tryAdvancePhase();
    }

    /**
     * @dev Allows the owner to set the threshold for a specific phase.
     *      This enables dynamic adjustment of requirements based on real-world observations.
     * @param _phase The phase for which to set the threshold.
     * @param _threshold The minimum number of stable partners required for this phase to advance.
     */
    function setPhaseThreshold(Phase _phase, uint256 _threshold) external onlyOwner {
        require(_phase != Phase.Complete, "Cannot set threshold for the Complete phase");
        phaseThresholds[_phase] = _threshold;
    }

    // --- Internal Functions ---

    /**
     * @dev Internal function to attempt to advance the current phase.
     *      It checks if the required number of stable partners for the current phase
     *      has been met and transitions to the next phase if so. This is the core
     *      logic for the "Rolling Sync" and gradual scaling.
     */
    function _tryAdvancePhase() internal {
        if (currentPhase == Phase.Complete) {
            return; // Already in the final phase, no further advancement needed.
        }

        uint256 requiredStablePartners = phaseThresholds[currentPhase];

        // Only advance if the current number of stable partners meets or exceeds the threshold.
        if (partnerStatusCounts[PartnerStatus.Stable] >= requiredStablePartners) {
            Phase oldPhase = currentPhase;
            Phase nextPhase;

            // Determine the next phase in the sequence.
            if (currentPhase == Phase.Pilot) {
                nextPhase = Phase.SmallBusiness;
            } else if (currentPhase == Phase.SmallBusiness) {
                nextPhase = Phase.Regional;
            } else if (currentPhase == Phase.Regional) {
                nextPhase = Phase.National;
            } else if (currentPhase == Phase.National) {
                nextPhase = Phase.Complete;
            } else {
                // This case should ideally not be reached if the enum and logic are consistent.
                return;
            }

            currentPhase = nextPhase;
            emit PhaseAdvanced(oldPhase, currentPhase, block.timestamp);
        }
    }

    // --- View Functions ---

    /**
     * @dev Returns the current phase of the Rolling Beta.
     * @return The current Phase enum value.
     */
    function getCurrentPhase() external view returns (Phase) {
        return currentPhase;
    }

    /**
     * @dev Returns the total number of partners currently in a specific status.
     * @param _status The PartnerStatus to query (e.g., Registered, Stable, Issue).
     * @return The count of partners in that status.
     */
    function getPartnerCountByStatus(PartnerStatus _status) external view returns (uint256) {
        return partnerStatusCounts[_status];
    }

    /**
     * @dev Returns the required number of stable partners for the current phase to advance.
     *      This helps external systems monitor progress towards the next phase.
     * @return The threshold for the current phase. Returns 0 if the system is already complete.
     */
    function getRequiredStablePartnersForCurrentPhase() external view returns (uint256) {
        if (currentPhase == Phase.Complete) {
            return 0; // No more requirements once the system is complete.
        }
        return phaseThresholds[currentPhase];
    }

    /**
     * @dev Returns the detailed information for a specific partner.
     * @param _partnerAddress The address of the partner to query.
     * @return registrationTime The timestamp of registration.
     * @return status The current status of the partner.
     * @return lastStatusUpdateTime The timestamp of the last status update.
     */
    function getPartnerDetails(address _partnerAddress)
        external
        view
        returns (uint256 registrationTime, PartnerStatus status, uint256 lastStatusUpdateTime)
    {
        PartnerInfo storage partner = partners[_partnerAddress];
        return (partner.registrationTime, partner.status, partner.lastStatusUpdateTime);
    }
}