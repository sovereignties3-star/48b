import { Router, Request, Response, NextFunction } from 'express';
import * as rewardsController from '../controllers/rewardsController';
import { verifyPartnerIdentity } from '../middleware/zkpMiddleware';

/**
 * @file Defines the API routes for the rewards system.
 * @description This router handles endpoints related to the incentive program for partners
 * integrating with the new economic infrastructure. It facilitates checking reward status,
 * viewing performance metrics, and claiming earned benefits like liquidity access.
 * The system is designed to be opt-in, encouraging participation through clear,
 * automated, and valuable rewards rather than mandates.
 */

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Rewards & Incentives
 *   description: Endpoints for the voluntary, performance-based rewards program.
 */

/**
 * @swagger
 * /api/rewards/tiers:
 *   get:
 *     summary: Retrieve the available reward tiers
 *     tags: [Rewards & Incentives]
 *     description: >
 *       Provides a public list of all available integration reward tiers.
 *       Each tier outlines the benefits, such as increased transaction speeds,
 *       levels of access to the liquidity pool, and performance bonus multipliers.
 *       This allows potential partners to see the advantages of joining the ecosystem.
 *     responses:
 *       200:
 *         description: A list of reward tiers and their associated benefits.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   tier:
 *                     type: string
 *                     example: "Pioneer"
 *                   description:
 *                     type: string
 *                     example: "Base tier for early adopters and small businesses."
 *                   liquidityAccess:
 *                     type: string
 *                     example: "Up to $1M"
 *                   transactionBonus:
 *                     type: string
 *                     example: "+5% speed"
 *       500:
 *         description: Internal server error.
 */
router.get('/tiers', rewardsController.getRewardTiers);

/**
 * @swagger
 * /api/rewards/leaderboard:
 *   get:
 *     summary: Get the public performance leaderboard
 *     tags: [Rewards & Incentives]
 *     description: >
 *       Displays a leaderboard of top-performing integrated partners based on metrics
 *       like transaction volume, processing speed, and uptime. This fosters healthy
 *       competition and showcases the efficiency of the network. Partner identities
 *       can be anonymized based on their privacy preferences.
 *     responses:
 *       200:
 *         description: An ordered list of top-performing partners.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   rank:
 *                     type: integer
 *                     example: 1
 *                   partnerName:
 *                     type: string
 *                     example: "Partner Alpha"
 *                   performanceScore:
 *                     type: number
 *                     example: 99.87
 *       500:
 *         description: Internal server error.
 */
router.get('/leaderboard', rewardsController.getLeaderboard);


// --- Protected Routes ---
// The following routes require a valid, privacy-preserving identity proof.
// The `verifyPartnerIdentity` middleware uses Zero-Knowledge Proofs to confirm
// the caller is a registered and valid partner without exposing any sensitive data.
router.use(verifyPartnerIdentity);

/**
 * @swagger
 * /api/rewards/status:
 *   get:
 *     summary: Check the reward status for the authenticated partner
 *     tags: [Rewards & Incentives]
 *     security:
 *       - ZKPAuth: []
 *     description: >
 *       Allows an integrated partner to check their current reward tier,
 *       accrued benefits, and eligibility for the next tier. The response is
 *       tailored to the authenticated partner making the request.
 *     responses:
 *       200:
 *         description: The partner's current reward status.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 partnerId:
 *                   type: string
 *                   example: "partner-uuid-1234"
 *                 currentTier:
 *                   type: string
 *                   example: "Pioneer"
 *                 accruedRewards:
 *                   type: object
 *                   properties:
 *                     liquidityCredit:
 *                       type: number
 *                       example: 500000
 *                     unclaimedBonuses:
 *                       type: number
 *                       example: 1250.75
 *                 nextTierProgress:
 *                   type: number
 *                   example: 0.75
 *       401:
 *         description: Unauthorized. The ZKP identity proof is invalid or missing.
 *       500:
 *         description: Internal server error.
 */
router.get('/status', rewardsController.getPartnerRewardStatus);

/**
 * @swagger
 * /api/rewards/performance:
 *   get:
 *     summary: Retrieve detailed performance metrics for the authenticated partner
 *     tags: [Rewards & Incentives]
 *     security:
 *       - ZKPAuth: []
 *     description: >
 *       Provides the authenticated partner with their specific performance data,
 *       such as transaction throughput, average latency, and uptime over various
 *       time windows. This data helps partners optimize their integration and
 *       track progress towards performance-based bonuses.
 *     responses:
 *       200:
 *         description: A detailed breakdown of the partner's performance metrics.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 partnerId:
 *                   type: string
 *                   example: "partner-uuid-1234"
 *                 metrics:
 *                   type: object
 *                   properties:
 *                     avgLatencyMs:
 *                       type: number
 *                       example: 45
 *                     transactionsLast24h:
 *                       type: integer
 *                       example: 150234
 *                     uptimePercentage:
 *                       type: number
 *                       example: 99.998
 *       401:
 *         description: Unauthorized. The ZKP identity proof is invalid or missing.
 *       500:
 *         description: Internal server error.
 */
router.get('/performance', rewardsController.getPartnerPerformanceMetrics);

/**
 * @swagger
 * /api/rewards/claim:
 *   post:
 *     summary: Claim accrued rewards
 *     tags: [Rewards & Incentives]
 *     security:
 *       - ZKPAuth: []
 *     description: >
 *       An endpoint for the authenticated partner to claim their earned rewards.
 *       The claim is processed by an autonomous smart contract, ensuring the
 *       transaction is transparent, immediate, and follows the predefined rules
 *       of the rewards program without human intervention.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               rewardType:
 *                 type: string
 *                 enum: [LIQUIDITY_CREDIT, PERFORMANCE_BONUS]
 *                 example: "PERFORMANCE_BONUS"
 *               amount:
 *                 type: number
 *                 description: "The specific amount to claim. If omitted, claims all available."
 *                 example: 1000
 *     responses:
 *       200:
 *         description: The claim was successfully processed.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "success"
 *                 transactionHash:
 *                   type: string
 *                   example: "0xabc123..."
 *                 message:
 *                   type: string
 *                   example: "Your claim for 1000 PERFORMANCE_BONUS has been processed."
 *       400:
 *         description: Bad request, e.g., insufficient rewards to claim.
 *       401:
 *         description: Unauthorized. The ZKP identity proof is invalid or missing.
 *       500:
 *         description: Internal server error or smart contract execution failed.
 */
router.post('/claim', rewardsController.claimPartnerRewards);

export default router;