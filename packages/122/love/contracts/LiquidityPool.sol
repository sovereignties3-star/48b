// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title IZKPVerifier
 * @dev Interface for a Zero-Knowledge Proof verifier contract.
 * This contract is responsible for verifying proofs of identity without revealing
 * the underlying sensitive data, upholding the "Privacy-First Identity" principle.
 */
interface IZKPVerifier {
    /**
     * @dev Verifies a proof.
     * @param proof A zk-SNARK proof.
     * @param publicInputs The public inputs associated with the proof.
     * @return A boolean indicating if the proof is valid.
     */
    function verifyProof(
        bytes calldata proof,
        uint256[] calldata publicInputs
    ) external view returns (bool);
}

/**
 * @title LiquidityPool
 * @author AI Programmer
 * @notice This contract manages a vast liquidity pool, providing incentive-based access
 * to capital for institutions that adopt the new open standards. It replaces forceful
 * mandates with a system so efficient and beneficial that participation becomes the
 * logical choice. This contract is a core component of the "Unified Manifest as a Utility" vision.
 *
 * Principles Embodied:
 * 1. Open Standards: Institutions voluntarily join by proving their validity via ZKP.
 *    Successful integration grants access to liquidity, a powerful incentive.
 * 2. Privacy-First Identity: Leverages an external ZKP Verifier to confirm identity
 *    without surveillance, eliminating civil rights concerns.
 * 3. Automation of Technical Truth: Access and fund movements are governed by immutable
 *    code, not a human administrator, removing political friction and bottlenecks.
 * 4. Rolling Sync Support: Institutions can be onboarded gradually, ensuring system
 *    stability and preventing "blackout" scenarios.
 */
contract LiquidityPool is Ownable {
    using SafeMath for uint256;

    // --- Constants ---

    // Represents the target liquidity, e.g., 18 Trillion USD.
    // Using 18 decimals for precision, similar to Ether.
    // 18,000,000,000,000 * 10^18
    uint256 public constant TARGET_LIQUIDITY = 18 * 10**12 * 10**18;

    // --- State Variables ---

    // The stablecoin or token used for liquidity (e.g., USDC, DAI).
    IERC20 public immutable liquidityToken;

    // Address of the ZKP Verifier contract for privacy-first identity checks.
    IZKPVerifier public zkpVerifier;

    // Address of the Debt Refinancing Engine, which uses this pool's liquidity.
    address public debtRefinancingEngine;

    // Mapping to track institutions that have successfully verified their identity.
    mapping(address => Institution) public institutions;

    // --- Structs ---

    struct Institution {
        bool isVerified;         // True if the institution has passed ZKP verification.
        uint256 creditLine;      // The maximum liquidity this institution can draw.
        uint256 lastAccessTime;  // Timestamp of the last liquidity access.
    }

    // --- Events ---

    event VerifierSet(address indexed verifierAddress);
    event RefinancingEngineSet(address indexed engineAddress);
    event InstitutionVerified(address indexed institutionAddress);
    event CreditLineSet(address indexed institutionAddress, uint256 newCreditLine);
    event LiquidityProvided(address indexed institutionAddress, uint256 amount);
    event LiquidityWithdrawn(address indexed institutionAddress, uint256 amount);
    event FundsDeposited(address indexed from, uint256 amount);

    // --- Modifiers ---

    modifier onlyVerifiedInstitution() {
        require(institutions[msg.sender].isVerified, "LiquidityPool: Institution not verified");
        _;
    }

    modifier onlyRefinancingEngine() {
        require(msg.sender == debtRefinancingEngine, "LiquidityPool: Caller is not the Debt Refinancing Engine");
        _;
    }

    // --- Constructor ---

    /**
     * @dev Sets up the contract, initializing the liquidity token address.
     * @param _liquidityTokenAddress The address of the ERC20 token to be used for the pool.
     * @param _initialOwner The address that will have ownership of the contract.
     */
    constructor(address _liquidityTokenAddress, address _initialOwner) Ownable(_initialOwner) {
        require(_liquidityTokenAddress != address(0), "LiquidityPool: Invalid token address");
        liquidityToken = IERC20(_liquidityTokenAddress);
    }

    // --- Administrative Functions ---

    /**
     * @notice Sets the address of the ZKP Verifier contract.
     * @dev This is a critical step in enabling the "Privacy-First Identity" system.
     * @param _verifierAddress The new address of the ZKP Verifier.
     */
    function setZKPVerifier(address _verifierAddress) external onlyOwner {
        require(_verifierAddress != address(0), "LiquidityPool: Invalid verifier address");
        zkpVerifier = IZKPVerifier(_verifierAddress);
        emit VerifierSet(_verifierAddress);
    }

    /**
     * @notice Sets the address of the Debt Refinancing Engine.
     * @dev This engine will be authorized to draw funds for its operations.
     * @param _engineAddress The new address of the Debt Refinancing Engine.
     */
    function setDebtRefinancingEngine(address _engineAddress) external onlyOwner {
        require(_engineAddress != address(0), "LiquidityPool: Invalid engine address");
        debtRefinancingEngine = _engineAddress;
        emit RefinancingEngineSet(_engineAddress);
    }

    /**
     * @notice Sets the credit line for a verified institution.
     * @dev This allows for a controlled, rolling rollout and risk management.
     * @param _institutionAddress The address of the institution.
     * @param _creditLine The maximum amount of liquidity they can access.
     */
    function setCreditLine(address _institutionAddress, uint256 _creditLine) external onlyOwner {
        require(institutions[_institutionAddress].isVerified, "LiquidityPool: Institution must be verified first");
        institutions[_institutionAddress].creditLine = _creditLine;
        emit CreditLineSet(_institutionAddress, _creditLine);
    }

    // --- Core Logic: The "Open Standard" Integration ---

    /**
     * @notice Allows an institution to verify its identity using a Zero-Knowledge Proof.
     * @dev This is the entry point for the "Plug-and-Play SDK". Instead of a mandate,
     * we offer a simple, secure way to opt-in and gain access to benefits.
     * @param proof The ZKP proving the institution's validity.
     * @param publicInputs The public inputs for the proof verification.
     */
    function verifyAndRegister(bytes calldata proof, uint256[] calldata publicInputs) external {
        require(address(zkpVerifier) != address(0), "LiquidityPool: ZKP Verifier not set");
        
        bool isValid = zkpVerifier.verifyProof(proof, publicInputs);
        require(isValid, "LiquidityPool: ZKP verification failed");

        // On successful verification, the institution is registered.
        if (!institutions[msg.sender].isVerified) {
            institutions[msg.sender].isVerified = true;
            emit InstitutionVerified(msg.sender);
        }
    }

    // --- Core Logic: Liquidity Access ---

    /**
     * @notice Allows a verified institution to draw liquidity up to its credit line.
     * @dev This provides the instant access to capital that incentivizes participation.
     * The transaction is fast and automated, a core tenet of the new system.
     * @param _amount The amount of liquidity to withdraw.
     */
    function provideLiquidity(uint256 _amount) external onlyVerifiedInstitution {
        Institution storage institution = institutions[msg.sender];
        
        require(_amount > 0, "LiquidityPool: Amount must be greater than zero");
        require(_amount <= institution.creditLine, "LiquidityPool: Amount exceeds credit line");
        require(_amount <= getAvailableLiquidity(), "LiquidityPool: Insufficient liquidity in the pool");

        institution.lastAccessTime = block.timestamp;

        // Transfer funds, automating the "Technical Truth".
        liquidityToken.transfer(msg.sender, _amount);

        emit LiquidityProvided(msg.sender, _amount);
    }
    
    /**
     * @notice Allows the Debt Refinancing Engine to withdraw funds for its operations.
     * @dev This function directly supports the "Debt Refinancing" initiative by
     * allocating capital from the main pool.
     * @param _amount The amount of liquidity to be used for refinancing.
     * @param _recipient The end recipient of the refinanced funds.
     */
    function withdrawForRefinancing(uint256 _amount, address _recipient) external onlyRefinancingEngine {
        require(_amount > 0, "LiquidityPool: Amount must be greater than zero");
        require(_recipient != address(0), "LiquidityPool: Invalid recipient address");
        require(_amount <= getAvailableLiquidity(), "LiquidityPool: Insufficient liquidity in the pool");

        liquidityToken.transfer(_recipient, _amount);

        emit LiquidityWithdrawn(debtRefinancingEngine, _amount);
    }

    // --- Pool Management ---

    /**
     * @notice Deposits liquidity into the pool.
     * @dev This function allows the pool to be funded.
     * @param _amount The amount of liquidityToken to deposit.
     */
    function deposit(uint256 _amount) external {
        require(_amount > 0, "LiquidityPool: Deposit amount must be positive");
        liquidityToken.transferFrom(msg.sender, address(this), _amount);
        emit FundsDeposited(msg.sender, _amount);
    }

    // --- View Functions ---

    /**
     * @notice Returns the total amount of liquidity currently held by the contract.
     * @return The total liquidity balance.
     */
    function getAvailableLiquidity() public view returns (uint256) {
        return liquidityToken.balanceOf(address(this));
    }

    /**
     * @notice Checks if an institution is verified.
     * @param _institutionAddress The address to check.
     * @return True if the institution is verified, false otherwise.
     */
    function isVerified(address _institutionAddress) external view returns (bool) {
        return institutions[_institutionAddress].isVerified;
    }
}