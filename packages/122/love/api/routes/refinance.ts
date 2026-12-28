import { Router, Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// --- Data Models ---
/**
 * Represents a single debt item submitted by a bank for refinancing.
 */
interface DebtDetail {
    debtorIdentifier: string; // A privacy-preserving identifier (e.g., ZKP-derived hash)
    originalCreditor: string; // Name of the original bank/creditor
    originalAmount: number; // Original principal amount of the debt
    currentInterestRate: number; // Current interest rate
    loanTermMonths: number; // Remaining loan term in months
    loanType: string; // e.g., 'mortgage', 'student loan', 'credit card', 'auto loan'
    originalLoanId: string; // Bank's internal unique ID for this loan
}

/**
 * Represents a batch submission of debts from a bank to the refinancing engine.
 */
interface DebtSubmission {
    id: string; // Unique ID for this submission batch
    bankId: string; // Identifier for the submitting bank
    submissionDate: string; // ISO date string of submission
    debts: DebtDetail[]; // Array of debts included in this submission
    status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'; // Current status of the submission
}

/**
 * Represents a debt that has been successfully refinanced by the Prosperity Bond Fund.
 */
interface RefinancedDebtRecord {
    refinanceId: string; // Unique ID for the refinanced debt record
    debtorIdentifier: string; // The privacy-preserving identifier of the debtor
    originalCreditor: string; // Original bank/creditor
    originalAmount: number; // Original principal amount
    refinancedAmount: number; // The amount purchased by the Prosperity Bond Fund (should be originalAmount)
    newInterestRate: 0; // Always 0% as per the executive order
    newCreditor: 'Prosperity Bond Fund'; // The new creditor
    refinanceDate: string; // ISO date string of when it was refinanced
    status: 'ACTIVE' | 'PAID_OFF'; // Current status of the refinanced debt
    originalLoanId: string; // Link back to the original bank's loan ID
}

// --- Mock In-Memory Data Stores (for demonstration purposes) ---
// In a production environment, these would be replaced by persistent database interactions.
const debtSubmissions: DebtSubmission[] = [];
const refinancedDebtRecords: RefinancedDebtRecord[] = [];

// --- Custom Request Interface for Type Safety ---
// Extends Express's Request interface to include custom properties added by middleware.
interface AuthenticatedRequest extends Request {
    bankId?: string;
    verifiedCitizenId?: string;
}

// --- Middleware Placeholders ---
// In a production system, these would integrate with robust authentication and ZKP services.

/**
 * Middleware to authenticate a submitting bank.
 * Expects 'x-bank-id' header.
 */
const authenticateBank = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const bankId = req.headers['x-bank-id'] as string;
    if (!bankId) {
        return res.status(401).json({ message: 'Unauthorized: Bank ID header (x-bank-id) missing.' });
    }
    // In a real system, validate bankId against a registry of approved financial institutions.
    req.bankId = bankId;
    next();
};

/**
 * Middleware to verify a Zero-Knowledge Proof (ZKP) for a citizen's identity.
 * Expects 'x-zkp-token' header.
 */
const verifyZKP = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const zkpToken = req.headers['x-zkp-token'] as string;
    if (!zkpToken) {
        return res.status(401).json({ message: 'Unauthorized: ZKP token header (x-zkp-token) missing.' });
    }
    // In a real system, this token would be sent to a ZKP verification service.
    // Upon successful verification, a privacy-preserving identifier (e.g., a hash)
    // would be returned, which is then used as the 'verifiedCitizenId'.
    // For this mock, we derive a simple ID.
    const verifiedCitizenId = `zkp-id-${zkpToken.substring(0, 8)}`; // Mocking a derived ID
    req.verifiedCitizenId = verifiedCitizenId;
    next();
};

// --- API Routes ---

/**
 * @route POST /api/refinance/submit
 * @description Allows authenticated banks to submit portfolios of debt for refinancing
 *              by the Automated Refinancing Engine.
 * @access Private (Bank authenticated)
 */
router.post('/submit', authenticateBank, async (req: AuthenticatedRequest, res: Response) => {
    const { debts } = req.body;
    const bankId = req.bankId;

    if (!Array.isArray(debts) || debts.length === 0) {
        return res.status(400).json({ message: 'Invalid request: "debts" array is required and cannot be empty.' });
    }

    // Basic validation for each debt item in the submission
    for (const debt of debts) {
        if (typeof debt.debtorIdentifier !== 'string' || !debt.debtorIdentifier.trim() ||
            typeof debt.originalCreditor !== 'string' || !debt.originalCreditor.trim() ||
            typeof debt.originalAmount !== 'number' || debt.originalAmount <= 0 ||
            typeof debt.currentInterestRate !== 'number' || debt.currentInterestRate < 0 ||
            typeof debt.loanTermMonths !== 'number' || debt.loanTermMonths <= 0 ||
            typeof debt.loanType !== 'string' || !debt.loanType.trim() ||
            typeof debt.originalLoanId !== 'string' || !debt.originalLoanId.trim()) {
            return res.status(400).json({ message: 'Invalid debt data: Each debt must contain valid debtorIdentifier, originalCreditor, originalAmount (positive), currentInterestRate (non-negative), loanTermMonths (positive), loanType, and originalLoanId.' });
        }
    }

    try {
        const submissionId = uuidv4();
        const newSubmission: DebtSubmission = {
            id: submissionId,
            bankId: bankId!, // bankId is guaranteed by authenticateBank middleware
            submissionDate: new Date().toISOString(),
            debts: debts,
            status: 'PENDING', // AI engine will pick this up for processing
        };
        debtSubmissions.push(newSubmission);

        // In a real system, this would trigger an event or message to the AI Refinancing Engine.
        // The AI engine would then asynchronously process these debts, purchase them using
        // the Prosperity Bond, and update their status.
        console.log(`[Refinance Engine] New debt submission ${submissionId} from bank ${bankId} received for processing.`);

        res.status(202).json({
            message: 'Debt portfolio submitted successfully for refinancing.',
            submissionId: submissionId,
            status: newSubmission.status,
            details: `The Automated Refinancing Engine will process ${debts.length} debts.`,
        });

    } catch (error: any) {
        console.error('Error submitting debt portfolio:', error);
        res.status(500).json({ message: 'Failed to submit debt portfolio.', error: error.message });
    }
});

/**
 * @route GET /api/refinance/status/:submissionId
 * @description Allows authenticated banks to check the status of a previously submitted debt portfolio.
 * @access Private (Bank authenticated)
 */
router.get('/status/:submissionId', authenticateBank, async (req: AuthenticatedRequest, res: Response) => {
    const { submissionId } = req.params;
    const bankId = req.bankId;

    try {
        const submission = debtSubmissions.find(s => s.id === submissionId && s.bankId === bankId);

        if (!submission) {
            return res.status(404).json({ message: 'Submission not found or you do not have access to this submission.' });
        }

        res.status(200).json({
            submissionId: submission.id,
            bankId: submission.bankId,
            submissionDate: submission.submissionDate,
            status: submission.status,
            numberOfDebts: submission.debts.length,
        });

    } catch (error: any) {
        console.error('Error retrieving submission status:', error);
        res.status(500).json({ message: 'Failed to retrieve submission status.', error: error.message });
    }
});

/**
 * @route GET /api/refinance/my-debts
 * @description Allows a privacy-first verified citizen to view all their debts that have been
 *              refinanced by the Automated Refinancing Engine.
 * @access Private (ZKP verified)
 */
router.get('/my-debts', verifyZKP, async (req: AuthenticatedRequest, res: Response) => {
    const verifiedCitizenId = req.verifiedCitizenId;

    try {
        // The 'debtorIdentifier' stored in refinancedDebtRecords must match the ZKP-derived ID.
        const citizenDebts = refinancedDebtRecords.filter(d => d.debtorIdentifier === verifiedCitizenId);

        if (citizenDebts.length === 0) {
            return res.status(404).json({ message: 'No refinanced debts found for this verified identity.' });
        }

        res.status(200).json({
            message: 'Successfully retrieved refinanced debts.',
            debts: citizenDebts.map(debt => ({
                refinanceId: debt.refinanceId,
                originalCreditor: debt.originalCreditor,
                originalAmount: debt.originalAmount,
                refinancedAmount: debt.refinancedAmount,
                newInterestRate: debt.newInterestRate,
                newCreditor: debt.newCreditor,
                refinanceDate: debt.refinanceDate,
                status: debt.status,
            })),
        });

    } catch (error: any) {
        console.error('Error retrieving citizen debts:', error);
        res.status(500).json({ message: 'Failed to retrieve citizen debts.', error: error.message });
    }
});

/**
 * @route POST /api/refinance/internal/process-completion
 * @description Internal endpoint for the Automated Refinancing Engine to report the completion
 *              of a debt refinancing batch. This endpoint should be secured for internal service
 *              communication only.
 * @access Internal (AI Engine only)
 */
router.post('/internal/process-completion', async (req: Request, res: Response) => {
    // In a production environment, this endpoint would require strong internal authentication
    // (e.g., mutual TLS, API key, or service mesh authentication) to ensure only the
    // AI Refinancing Engine can call it.
    const { submissionId, processedDebts, failedDebts } = req.body;

    if (!submissionId || !Array.isArray(processedDebts) || !Array.isArray(failedDebts)) {
        return res.status(400).json({ message: 'Invalid request payload for process completion. Missing submissionId, processedDebts, or failedDebts arrays.' });
    }

    try {
        const submissionIndex = debtSubmissions.findIndex(s => s.id === submissionId);
        if (submissionIndex === -1) {
            return res.status(404).json({ message: 'Original debt submission not found.' });
        }

        const submission = debtSubmissions[submissionIndex];
        submission.status = 'COMPLETED'; // Mark the batch as completed

        // Add successfully processed debts to the global refinanced records
        processedDebts.forEach((debt: DebtDetail) => {
            const refinancedRecord: RefinancedDebtRecord = {
                refinanceId: uuidv4(),
                debtorIdentifier: debt.debtorIdentifier,
                originalCreditor: debt.originalCreditor,
                originalAmount: debt.originalAmount,
                refinancedAmount: debt.originalAmount, // The amount purchased is the original principal
                newInterestRate: 0, // As per the executive order
                newCreditor: 'Prosperity Bond Fund',
                refinanceDate: new Date().toISOString(),
                status: 'ACTIVE', // The debt is now active under the new terms
                originalLoanId: debt.originalLoanId,
            };
            refinancedDebtRecords.push(refinancedRecord);
        });

        console.log(`[Refinance Engine Callback] Submission ${submissionId} completed. Processed: ${processedDebts.length}, Failed: ${failedDebts.length}.`);

        res.status(200).json({ message: 'Refinancing process completion reported successfully.' });

    } catch (error: any) {
        console.error('Error processing AI engine completion callback:', error);
        res.status(500).json({ message: 'Failed to process completion callback.', error: error.message });
    }
});

export default router;