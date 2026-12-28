import { Router, Request, Response } from 'express';
import { 
  Configuration, 
  PlaidApi, 
  PlaidEnvironments, 
  Products, 
  CountryCode,
  ProcessorTokenCreateRequestProcessorEnum
} from 'plaid';
import {
  filterUsInstitutions,
  findInstitutionById,
  getUsInstitutionsSummary,
} from '../src/data/usInstitutions';

export const plaidApiRouter = Router();

// In-memory dynamic processor token store with environment fallback
let dynamicPlaidProcessorToken: string = process.env.PLAID_PROCESSOR_TOKEN || '';

export function getActiveProcessorToken(): string {
  return (dynamicPlaidProcessorToken || process.env.PLAID_PROCESSOR_TOKEN || '').trim();
}

export function setActiveProcessorToken(token: string): void {
  dynamicPlaidProcessorToken = (token || '').trim();
  process.env.PLAID_PROCESSOR_TOKEN = dynamicPlaidProcessorToken;
}

const getPlaidClient = () => {
  const PLAID_CLIENT_ID = process.env.PLAID_CLIENT_ID || '';
  const PLAID_SECRET = process.env.PLAID_SECRET || '';
  const PLAID_ENV = process.env.PLAID_ENV || 'sandbox';

  if (!PLAID_CLIENT_ID || !PLAID_SECRET) {
    console.error('CRITICAL: Plaid credentials missing in environment.');
  }

  const configuration = new Configuration({
    basePath: PlaidEnvironments[PLAID_ENV],
    baseOptions: {
      headers: {
        'PLAID-CLIENT-ID': PLAID_CLIENT_ID,
        'PLAID-SECRET': PLAID_SECRET,
      },
    },
  });

  return new PlaidApi(configuration);
};

// 1. Create Link Token
plaidApiRouter.post('/create-link-token', async (req: Request, res: Response) => {
  try {
    const PLAID_CLIENT_ID = process.env.PLAID_CLIENT_ID || '';
    const PLAID_SECRET = process.env.PLAID_SECRET || '';
    if (!PLAID_CLIENT_ID || !PLAID_SECRET) {
      return res.json({
        link_token: null,
        configured: false,
        message: 'Plaid Link API credentials (PLAID_CLIENT_ID / PLAID_SECRET) are not configured in this environment. Browse all 302 US institutions below or set sandbox credentials in .env.',
      });
    }

    const { userId } = req.body;
    const plaidClient = getPlaidClient();
    
    const request = {
      user: { client_user_id: userId || 'user-id' },
      client_name: 'Kronos Apex Financial',
      products: [Products.Auth],
      country_codes: [CountryCode.Us],
      language: 'en',
    };

    const response = await plaidClient.linkTokenCreate(request as any);
    res.json(response.data);
  } catch (error: any) {
    console.error('Plaid Link Token Error:', error.response?.data || error.message);
    res.status(500).json({ error: error.response?.data || error.message });
  }
});

// 2. Exchange Public Token
plaidApiRouter.post('/exchange-public-token', async (req: Request, res: Response) => {
  try {
    const { publicToken } = req.body;
    const plaidClient = getPlaidClient();
    const response = await plaidClient.itemPublicTokenExchange({
      public_token: publicToken,
    });
    res.json(response.data);
  } catch (error: any) {
    console.error('Plaid Token Exchange Error:', error.response?.data || error.message);
    res.status(500).json({ error: error.response?.data || error.message });
  }
});

// 3. Create Processor Token for Modern Treasury
plaidApiRouter.post('/create-processor-token', async (req: Request, res: Response) => {
  try {
    const { accessToken, accountId, processor = 'modern_treasury' } = req.body;
    
    if (!accessToken || !accountId) {
      return res.status(400).json({ error: 'accessToken and accountId are required' });
    }

    const plaidClient = getPlaidClient();
    const response = await plaidClient.processorTokenCreate({
      access_token: accessToken,
      account_id: accountId,
      processor: processor as ProcessorTokenCreateRequestProcessorEnum,
    });

    if (response.data?.processor_token) {
      setActiveProcessorToken(response.data.processor_token);
    }

    res.json({
      ...response.data,
      activeProcessorToken: getActiveProcessorToken(),
      persistedInSession: true,
    });
  } catch (error: any) {
    console.error('Plaid Processor Token Error:', error.response?.data || error.message);
    res.status(500).json({ error: error.response?.data || error.message });
  }
});

// 4. Fetch Account Data via Processor Token (Transparency/Verify)
plaidApiRouter.post('/processor/auth/get', async (req: Request, res: Response) => {
  try {
    const { processorToken } = req.body;
    const effectiveToken = (processorToken || getActiveProcessorToken()).trim();
    if (!effectiveToken) {
      return res.status(400).json({ error: 'processorToken is required or must be active in session' });
    }

    const plaidClient = getPlaidClient();
    const response = await plaidClient.processorAuthGet({
      processor_token: effectiveToken,
    });
    res.json(response.data);
  } catch (error: any) {
    console.error('Plaid Processor Auth Error:', error.response?.data || error.message);
    res.status(500).json({ error: error.response?.data || error.message });
  }
});

// 5. Get Active Dynamically Saved Processor Token across sessions
plaidApiRouter.get('/active-processor-token', (req: Request, res: Response) => {
  const token = getActiveProcessorToken();
  res.json({
    success: true,
    processorToken: token,
    isSet: Boolean(token),
    source: dynamicPlaidProcessorToken ? 'DYNAMIC_MEMORY' : (process.env.PLAID_PROCESSOR_TOKEN ? 'ENVIRONMENT_VARIABLE' : 'UNSET'),
    updatedAt: new Date().toISOString(),
  });
});

// 6. Set/Save Active Processor Token Dynamically
plaidApiRouter.post('/active-processor-token', (req: Request, res: Response) => {
  const { processorToken } = req.body || {};
  if (typeof processorToken === 'string') {
    setActiveProcessorToken(processorToken);
  }
  const token = getActiveProcessorToken();
  res.json({
    success: true,
    processorToken: token,
    isSet: Boolean(token),
    message: token ? 'Active Plaid Processor Token dynamically persisted for session traversal.' : 'Active Processor Token cleared.',
    updatedAt: new Date().toISOString(),
  });
});

// 7. Delete Active Processor Token
plaidApiRouter.delete('/active-processor-token', (req: Request, res: Response) => {
  setActiveProcessorToken('');
  res.json({
    success: true,
    processorToken: '',
    isSet: false,
    message: 'Active Processor Token cleared from runtime memory and environment.',
  });
});

// 8. US Institutions Catalog Summary
plaidApiRouter.get('/institutions/summary', (_req: Request, res: Response) => {
  const summary = getUsInstitutionsSummary();
  res.json({
    success: true,
    ...summary,
  });
});

// 9. Query US Institutions Catalog
plaidApiRouter.get('/institutions', (req: Request, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  const oauth = typeof req.query.oauth === 'string' ? req.query.oauth : undefined;
  const product = typeof req.query.product === 'string' ? req.query.product : undefined;
  const routing = typeof req.query.routing === 'string' ? req.query.routing : undefined;
  const dtc = typeof req.query.dtc === 'string' ? req.query.dtc : undefined;
  const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 50;
  const offset = typeof req.query.offset === 'string' ? Number(req.query.offset) : 0;

  const result = filterUsInstitutions({
    q,
    oauth,
    product,
    routing,
    dtc,
    limit,
    offset,
  });

  res.json({
    success: true,
    ...result,
  });
});

// 10. Lookup Single US Institution by ID
plaidApiRouter.get('/institutions/:institutionId', (req: Request, res: Response) => {
  const { institutionId } = req.params;
  const institution = findInstitutionById(institutionId);
  if (!institution) {
    return res.status(404).json({
      success: false,
      error: `Institution not found: ${institutionId}`,
    });
  }
  res.json({
    success: true,
    institution,
  });
});

