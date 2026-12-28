import { Router, Request, Response } from 'express';

export const mastercardNotificationsRouter = Router();

// In-memory store of received notifications in sandbox
const sandboxNotifications: any[] = [
  {
    transUid: "20240828YGSGDH",
    cardReference: "6c9a079c-18dc-4881-9907-467aad648333",
    cardLastNumbers: "2323",
    merchantName: "Centra",
    transactionAmount: 10.50,
    transactionCurrency: "USD",
    cardholderAmount: 10.50,
    cardholderCurrency: "USD",
    referenceNumber: "VNSYVW",
    systemDateTime: "2021-06-02T16:33:57+0100",
    merchantCategoryCode: "5812",
    acquirerId: "453286",
    preAuthorizedTransaction: true,
    recurringTransaction: true,
    channel: "POS",
    issuerResponse: "APPROVED",
    messageType: "AUTH_RESPONSE",
    transmissionDate: "0827",
    transmissionTime: "180259",
    transactionType: "28",
    createdAt: new Date().toISOString()
  }
];

/**
 * POST /api/mastercard/notifications or /server/notifications
 * Implements Mastercard Transaction Notification Service API
 */
mastercardNotificationsRouter.post('/notifications', (req: Request, res: Response) => {
  try {
    const body = req.body;
    const txAmount = body?.transactionAmount ?? body?.amount;
    if (!body || !body.cardReference || txAmount === undefined || txAmount === null) {
      return res.status(400).json({
        success: false,
        error: "Missing required transaction notification fields (cardReference, transactionAmount)"
      });
    }

    const notificationId = `notif_${Math.random().toString(36).substring(2, 9)}`;
    const notificationRecord = {
      ...body,
      notificationId,
      transactionAmount: Number(txAmount),
      transactionCurrency: body.transactionCurrency || body.currency || 'USD',
      receivedAt: new Date().toISOString()
    };

    sandboxNotifications.unshift(notificationRecord);
    if (sandboxNotifications.length > 50) sandboxNotifications.pop();

    res.status(200).json({
      success: true,
      notificationId,
      message: 'Transaction notification accepted and card reference is known.',
      data: notificationRecord
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/mastercard/notifications
 * Retrieves sandbox notification history
 */
mastercardNotificationsRouter.get('/notifications', (_req: Request, res: Response) => {
  res.json({
    success: true,
    count: sandboxNotifications.length,
    notifications: sandboxNotifications
  });
});
