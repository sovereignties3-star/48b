// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/structs/EnumerableSet.sol";

/**
 * @title SovereignLedger
 * @dev Manages the Sovereign Ledger, enforcing deterministic execution and state transitions.
 *      This ledger is managed by The Sovereign Ledger Authority (SLA).
 */
contract SovereignLedger is Ownable {
    using EnumerableSet for EnumerableSet.AddressSet;
    using ECDSA for bytes32;

    // --- State Variables ---

    // The Sovereign Ledger Authority (SLA) is the owner of this contract.
    // The SLA is responsible for the overall governance and strategic direction of the ledger.

    // Stores all registered entities (e.g., nodes, participants) that are authorized to interact with the ledger.
    EnumerableSet.AddressSet private _registeredEntities;

    // Maps an entity's address to its unique identifier and status.
    mapping(address => Entity) private _entities;

    // Stores the cryptographic hash of the Executive Order, serving as the immutable anchor for the ledger's genesis state.
    bytes32 public immutable executiveOrderHash;

    // Tracks the current deterministic state of the ledger. State transitions are strictly controlled.
    uint256 public currentLedgerState;

    // --- Structs ---

    /**
     * @dev Represents an entity registered on the Sovereign Ledger.
     * @param id A unique identifier for the entity.
     * @param isRegistered Flag indicating if the entity is currently registered.
     * @param status The current operational status of the entity (e.g., Active, Suspended, Deactivated).
     */
    struct Entity {
        bytes32 id;
        bool isRegistered;
        EntityStatus status;
    }

    /**
     * @dev Defines the possible statuses for an entity on the ledger.
     */
    enum EntityStatus {
        Unknown,
        Active,
        Suspended,
        Deactivated
    }

    // --- Events ---

    /**
     * @dev Emitted when a new entity is registered on the ledger.
     * @param entityAddress The address of the registered entity.
     * @param entityId The unique identifier of the entity.
     */
    event EntityRegistered(address indexed entityAddress, bytes32 entityId);

    /**
     * @dev Emitted when an entity's status is updated.
     * @param entityAddress The address of the entity.
     * @param newStatus The new status of the entity.
     */
    event EntityStatusUpdated(address indexed entityAddress, EntityStatus newStatus);

    /**
     * @dev Emitted when the ledger state is transitioned to a new deterministic state.
     * @param newState The new ledger state.
     */
    event LedgerStateTransitioned(uint256 newState);

    // --- Modifiers ---

    /**
     * @dev Modifier to ensure an address is a registered entity on the ledger.
     */
    modifier onlyRegisteredEntity() {
        require(_entities[msg.sender].isRegistered, "SovereignLedger: Caller is not a registered entity.");
        require(_entities[msg.sender].status == EntityStatus.Active, "SovereignLedger: Entity is not active.");
        _;
    }

    // --- Constructor ---

    /**
     * @dev Initializes the SovereignLedger contract.
     * @param _initialExecutiveOrderHash The cryptographic hash of the Executive Order that serves as the ledger's genesis state.
     */
    constructor(bytes32 _initialExecutiveOrderHash) {
        // The owner of this contract is the SLA, which is set during deployment.
        // The initial executive order hash anchors the ledger's genesis state.
        executiveOrderHash = _initialExecutiveOrderHash;
        currentLedgerState = 0; // Initial state is 0.
    }

    // --- Core Functions ---

    /**
     * @dev Registers a new entity on the Sovereign Ledger. Only the SLA can perform this action.
     * @param entityAddress The address of the entity to register.
     * @param entityId The unique identifier for the entity.
     */
    function registerEntity(address entityAddress, bytes32 entityId) public onlyOwner {
        require(entityAddress != address(0), "SovereignLedger: Invalid address.");
        require(!_entities[entityAddress].isRegistered, "SovereignLedger: Entity already registered.");

        _entities[entityAddress] = Entity({
            id: entityId,
            isRegistered: true,
            status: EntityStatus.Active
        });
        _registeredEntities.add(entityAddress);

        emit EntityRegistered(entityAddress, entityId);
    }

    /**
     * @dev Updates the status of a registered entity. Only the SLA can perform this action.
     * @param entityAddress The address of the entity whose status is to be updated.
     * @param newStatus The new status for the entity.
     */
    function updateEntityStatus(address entityAddress, EntityStatus newStatus) public onlyOwner {
        require(_entities[entityAddress].isRegistered, "SovereignLedger: Entity not registered.");
        require(newStatus != EntityStatus.Unknown, "SovereignLedger: Cannot update to Unknown status.");

        _entities[entityAddress].status = newStatus;
        emit EntityStatusUpdated(entityAddress, newStatus);
    }

    /**
     * @dev Transitions the ledger to a new deterministic state. Only the SLA can initiate this.
     * @param newState The new state value.
     */
    function transitionLedgerState(uint256 newState) public onlyOwner {
        // In a real-world scenario, state transitions would be governed by complex logic,
        // potentially involving consensus mechanisms or predefined milestones.
        // For this example, we simply increment the state.
        currentLedgerState = newState;
        emit LedgerStateTransitioned(newState);
    }

    /**
     * @dev Retrieves the status of a registered entity.
     * @param entityAddress The address of the entity to query.
     * @return The current status of the entity.
     */
    function getEntityStatus(address entityAddress) public view returns (EntityStatus) {
        if (!_entities[entityAddress].isRegistered) {
            return EntityStatus.Unknown;
        }
        return _entities[entityAddress].status;
    }

    /**
     * @dev Retrieves the unique identifier of a registered entity.
     * @param entityAddress The address of the entity to query.
     * @return The unique identifier of the entity.
     */
    function getEntityId(address entityAddress) public view returns (bytes32) {
        require(_entities[entityAddress].isRegistered, "SovereignLedger: Entity not registered.");
        return _entities[entityAddress].id;
    }

    /**
     * @dev Returns the total number of registered entities.
     * @return The count of registered entities.
     */
    function getRegisteredEntitiesCount() public view returns (uint256) {
        return _registeredEntities.length();
    }

    /**
     * @dev Returns the address of a registered entity at a specific index.
     * @param index The index of the entity to retrieve.
     * @return The address of the registered entity.
     */
    function getRegisteredEntityAtIndex(uint256 index) public view returns (address) {
        return _registeredEntities.at(index);
    }

    // --- Security Functions ---

    /**
     * @dev Verifies a signature against a message hash and the entity's registered public key.
     *      This function assumes the entity's public key is implicitly known or derivable
     *      from its address/identity, which is a simplification. In a real system,
     *      public keys would be managed via certificates or a dedicated registry.
     * @param messageHash The hash of the message that was signed.
     * @param signature The signature provided by the entity.
     * @return True if the signature is valid and corresponds to a registered, active entity.
     */
    function verifyEntitySignature(bytes32 messageHash, bytes memory signature) public view returns (bool) {
        Entity storage entity = _entities[msg.sender];
        if (!entity.isRegistered || entity.status != EntityStatus.Active) {
            return false;
        }

        // In a real-world scenario, we would need a way to map the entityAddress
        // to its public key. For this example, we'll simulate verification.
        // A common approach is to use a pre-registered public key or a mechanism
        // to derive it. Here, we'll assume a simplified check.

        // IMPORTANT: This is a placeholder for actual public key verification.
        // In a production system, you would use a robust method to verify the signature
        // against the entity's known public key. For example, if the entityId itself
        // was a public key or contained information to retrieve it.

        // Example placeholder verification:
        // address recoveredAddress = ECDSA.recover(messageHash, signature);
        // return recoveredAddress == msg.sender;

        // For demonstration purposes, we'll return true if the entity is active.
        // Replace this with actual cryptographic verification.
        return true;
    }

    /**
     * @dev A function that can only be called by a registered and active entity,
     *      demonstrating the use of the 'onlyRegisteredEntity' modifier.
     *      This function would typically perform a ledger-specific operation.
     */
    function performLedgerOperation() public onlyRegisteredEntity {
        // Placeholder for a ledger operation that requires entity authentication.
        // For example, submitting a transaction, updating a record, etc.
    }

    // --- SLA Administrative Functions ---

    /**
     * @dev Allows the SLA to deregister an entity.
     * @param entityAddress The address of the entity to deregister.
     */
    function deregisterEntity(address entityAddress) public onlyOwner {
        require(_entities[entityAddress].isRegistered, "SovereignLedger: Entity not registered.");

        _registeredEntities.remove(entityAddress);
        delete _entities[entityAddress];
    }

    /**
     * @dev Allows the SLA to retrieve the hash of the Executive Order.
     * @return The hash of the Executive Order.
     */
    function getExecutiveOrderHash() public view returns (bytes32) {
        return executiveOrderHash;
    }
}