import express, { Request, Response } from 'express';
import {
  ChainListEntry,
  buildEip155Filename,
  isAllowedPublicHttpsEndpoint,
  isTestnetChainEntry,
  sanitizeChainIdInt,
  validateCosmosBundle,
  validateEip155ChainJson,
} from '../src/utils/chainRegistryBuilder';

export const chainRegistryRouter = express.Router();

// Minimal fallback catalog used only if live chainid.network cannot be reached from the container
const FALLBACK_CHAINLIST: ChainListEntry[] = [
  {
    name: 'Ethereum Mainnet',
    chain: 'ETH',
    chainId: 1,
    networkId: 1,
    shortName: 'eth',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpc: ['https://ethereum-rpc.publicnode.com', 'https://cloudflare-eth.com'],
    faucets: [],
    infoURL: 'https://ethereum.org',
    explorers: [{ name: 'etherscan', url: 'https://etherscan.io', standard: 'EIP3091' }],
    testnet: false,
  },
  {
    name: 'Optimism Mainnet',
    chain: 'ETH',
    chainId: 10,
    networkId: 10,
    shortName: 'oeth',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpc: ['https://mainnet.optimism.io'],
    faucets: [],
    infoURL: 'https://optimism.io',
    explorers: [{ name: 'optimistic etherscan', url: 'https://optimistic.etherscan.io', standard: 'EIP3091' }],
    testnet: false,
  },
  {
    name: 'Polygon Mainnet',
    chain: 'Polygon',
    chainId: 137,
    networkId: 137,
    shortName: 'pol',
    nativeCurrency: { name: 'POL', symbol: 'POL', decimals: 18 },
    rpc: ['https://polygon-rpc.com'],
    faucets: [],
    infoURL: 'https://polygon.technology',
    explorers: [{ name: 'polygonscan', url: 'https://polygonscan.com', standard: 'EIP3091' }],
    testnet: false,
  },
  {
    name: 'Base Mainnet',
    chain: 'ETH',
    chainId: 8453,
    networkId: 8453,
    shortName: 'base',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpc: ['https://mainnet.base.org'],
    faucets: [],
    infoURL: 'https://base.org',
    explorers: [{ name: 'basescan', url: 'https://basescan.org', standard: 'EIP3091' }],
    testnet: false,
  },
  {
    name: 'Arbitrum One',
    chain: 'ETH',
    chainId: 42161,
    networkId: 42161,
    shortName: 'arb1',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpc: ['https://arb1.arbitrum.io/rpc'],
    faucets: [],
    infoURL: 'https://arbitrum.io',
    explorers: [{ name: 'arbiscan', url: 'https://arbiscan.io', standard: 'EIP3091' }],
    testnet: false,
  },
  {
    name: 'Avalanche C-Chain',
    chain: 'AVAX',
    chainId: 43114,
    networkId: 43114,
    shortName: 'avax',
    nativeCurrency: { name: 'Avalanche', symbol: 'AVAX', decimals: 18 },
    rpc: ['https://api.avax.network/ext/bc/C/rpc'],
    faucets: [],
    infoURL: 'https://www.avax.network/',
    explorers: [{ name: 'snowtrace', url: 'https://snowtrace.io', standard: 'EIP3091' }],
    testnet: false,
  },
  {
    name: 'Base Sepolia Testnet',
    chain: 'ETH',
    chainId: 84532,
    networkId: 84532,
    shortName: 'basesep',
    nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
    rpc: ['https://sepolia.base.org'],
    faucets: ['https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet'],
    infoURL: 'https://base.org',
    explorers: [{ name: 'basescan', url: 'https://sepolia.basescan.org', standard: 'EIP3091' }],
    testnet: true,
  },
  {
    name: 'Polygon Amoy Testnet',
    chain: 'Polygon',
    chainId: 80002,
    networkId: 80002,
    shortName: 'polygonamoy',
    nativeCurrency: { name: 'POL', symbol: 'POL', decimals: 18 },
    rpc: ['https://rpc-amoy.polygon.technology'],
    faucets: ['https://faucet.polygon.technology/'],
    infoURL: 'https://polygon.technology/',
    explorers: [{ name: 'oklink', url: 'https://www.oklink.com/amoy', standard: 'EIP3091' }],
    testnet: true,
  },
  {
    name: 'Ethereum Sepolia Testnet',
    chain: 'ETH',
    chainId: 11155111,
    networkId: 11155111,
    shortName: 'sep',
    nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
    rpc: ['https://ethereum-sepolia-rpc.publicnode.com'],
    faucets: ['https://sepoliafaucet.com'],
    infoURL: 'https://sepolia.otterscan.io',
    explorers: [{ name: 'etherscan-sepolia', url: 'https://sepolia.etherscan.io', standard: 'EIP3091' }],
    testnet: true,
  },
  {
    name: 'Ethereum Holesky Testnet',
    chain: 'ETH',
    chainId: 17000,
    networkId: 17000,
    shortName: 'holesky',
    nativeCurrency: { name: 'Testnet ETH', symbol: 'ETH', decimals: 18 },
    rpc: ['https://ethereum-holesky-rpc.publicnode.com'],
    faucets: ['https://cloud.google.com/application/web3/faucet/ethereum/holesky'],
    infoURL: 'https://holesky.ethpandaops.io',
    explorers: [{ name: 'holesky-etherscan', url: 'https://holesky.etherscan.io', standard: 'EIP3091' }],
    testnet: true,
  },
  {
    name: 'OP Sepolia Testnet',
    chain: 'ETH',
    chainId: 11155420,
    networkId: 11155420,
    shortName: 'opsep',
    nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
    rpc: ['https://sepolia.optimism.io'],
    faucets: ['https://app.optimism.io/faucet'],
    infoURL: 'https://optimism.io',
    explorers: [{ name: 'optimism-sepolia-etherscan', url: 'https://sepolia-optimism.etherscan.io', standard: 'EIP3091' }],
    testnet: true,
  },
  {
    name: 'Arbitrum Sepolia',
    chain: 'ETH',
    chainId: 421614,
    networkId: 421614,
    shortName: 'arb-sep',
    nativeCurrency: { name: 'Arbitrum Sepolia Ether', symbol: 'ETH', decimals: 18 },
    rpc: ['https://sepolia-rollup.arbitrum.io/rpc'],
    faucets: ['https://faucet.quicknode.com/arbitrum/sepolia'],
    infoURL: 'https://arbitrum.io',
    explorers: [{ name: 'arbiscan-sepolia', url: 'https://sepolia.arbiscan.io', standard: 'EIP3091' }],
    testnet: true,
  },
  {
    name: 'Avalanche Fuji Testnet',
    chain: 'AVAX',
    chainId: 43113,
    networkId: 43113,
    shortName: 'fuji',
    nativeCurrency: { name: 'Avalanche', symbol: 'AVAX', decimals: 18 },
    rpc: ['https://api.avax-test.network/ext/bc/C/rpc'],
    faucets: ['https://core.app/tools/testnet-faucet/'],
    infoURL: 'https://cchain.explorer.avax-test.network',
    explorers: [{ name: 'snowtrace-fuji', url: 'https://testnet.snowtrace.io', standard: 'EIP3091' }],
    testnet: true,
  },
];

let cachedChains: ChainListEntry[] | null = null;
let cacheTimestamp = 0;
let cacheSource: 'live-chainlist' | 'fallback-snapshot' = 'fallback-snapshot';
const CACHE_TTL_MS = 15 * 60 * 1000;

async function fetchChainListCatalog(): Promise<{ chains: ChainListEntry[]; source: 'live-chainlist' | 'fallback-snapshot' }> {
  if (cachedChains && Date.now() - cacheTimestamp < CACHE_TTL_MS) {
    return { chains: cachedChains, source: cacheSource };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const resp = await fetch('https://chainid.network/chains.json', {
      headers: { Accept: 'application/json', 'User-Agent': 'KronosApex-ChainRegistry/1.0' },
      signal: controller.signal,
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Unexpected ChainList payload');
    }
    cachedChains = data as ChainListEntry[];
    cacheTimestamp = Date.now();
    cacheSource = 'live-chainlist';
    return { chains: cachedChains, source: cacheSource };
  } catch {
    return {
      chains: cachedChains || FALLBACK_CHAINLIST,
      source: cachedChains ? cacheSource : 'fallback-snapshot',
    };
  } finally {
    clearTimeout(timer);
  }
}

function readGithubToken(req: Request): string | null {
  const headerToken = (req.headers['x-github-token'] as string | undefined)?.trim();
  if (headerToken) return headerToken;
  const auth = req.headers.authorization;
  if (auth && auth.toLowerCase().startsWith('bearer ')) {
    const t = auth.slice(7).trim();
    if (t) return t;
  }
  const envToken = (process.env.GITHUB_TOKEN || '').trim();
  return envToken || null;
}

async function githubFetch(url: string, token: string, init: RequestInit = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const resp = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'KronosApex-ChainRegistry/1.0',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers || {}),
      },
      signal: controller.signal,
    });
    const text = await resp.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = { raw: text };
    }
    return { ok: resp.ok, status: resp.status, data: json };
  } finally {
    clearTimeout(timer);
  }
}

// GET /api/rpc/registry/chainlist?q=...&includeTestnets=true&limit=40
chainRegistryRouter.get('/chainlist', async (req: Request, res: Response) => {
  const query = String(req.query.q || '').trim().toLowerCase();
  const includeTestnets = String(req.query.includeTestnets ?? 'true').toLowerCase() !== 'false';
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 40) || 40));

  const { chains, source } = await fetchChainListCatalog();
  const filtered = chains
    .filter((c) => {
      const isTest = isTestnetChainEntry(c);
      if (!includeTestnets && isTest) return false;
      if (!query) return true;
      return (
        String(c.chainId).includes(query) ||
        String(c.name || '').toLowerCase().includes(query) ||
        String(c.shortName || '').toLowerCase().includes(query) ||
        String(c.chain || '').toLowerCase().includes(query) ||
        String(c.nativeCurrency?.symbol || '').toLowerCase().includes(query)
      );
    })
    .slice(0, limit)
    .map((c) => ({
      name: c.name,
      chain: c.chain,
      chainId: c.chainId,
      networkId: c.networkId ?? c.chainId,
      shortName: c.shortName,
      nativeCurrency: c.nativeCurrency,
      rpc: (c.rpc || []).filter((u) => typeof u === 'string' && !u.includes('${')).slice(0, 4),
      faucets: (c.faucets || []).slice(0, 3),
      infoURL: c.infoURL || '',
      explorers: (c.explorers || []).slice(0, 2),
      testnet: isTestnetChainEntry(c),
    }));

  res.json({
    success: true,
    source,
    totalCatalogCount: chains.length,
    includeTestnets,
    count: filtered.length,
    chains: filtered,
  });
});

// GET /api/rpc/registry/check/:chainId
chainRegistryRouter.get('/check/:chainId', async (req: Request, res: Response) => {
  const chainId = sanitizeChainIdInt(req.params.chainId);
  if (!chainId) {
    return res.status(400).json({ success: false, error: 'chainId must be a positive integer.' });
  }
  const filename = buildEip155Filename(chainId);
  const { chains, source } = await fetchChainListCatalog();
  const chainListMatches = chains
    .filter((c) => Number(c.chainId) === chainId)
    .map((c) => ({
      name: c.name,
      shortName: c.shortName,
      chain: c.chain,
      chainId: c.chainId,
      testnet: isTestnetChainEntry(c),
      infoURL: c.infoURL,
    }));

  // Also check ethereum-lists/chains repo directly for un-synced recent PR merges
  let githubFileExists: boolean | null = null;
  let githubCheckUrl = `https://github.com/ethereum-lists/chains/blob/master/${filename}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const ghResp = await fetch(
      `https://api.github.com/repos/ethereum-lists/chains/contents/${filename}`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'KronosApex-ChainRegistry/1.0',
        },
        signal: controller.signal,
      }
    );
    if (ghResp.status === 200) githubFileExists = true;
    else if (ghResp.status === 404) githubFileExists = false;
  } catch {
    githubFileExists = null;
  } finally {
    clearTimeout(timer);
  }

  const claimed = chainListMatches.length > 0 || githubFileExists === true;
  res.json({
    success: true,
    chainId,
    chainIdHex: '0x' + chainId.toString(16),
    filename,
    available: !claimed,
    source,
    totalCatalogCount: chains.length,
    chainListMatches,
    githubFileExists,
    githubCheckUrl,
    forkUrl: 'https://github.com/ethereum-lists/chains/fork',
    chainlistSearchUrl: `https://chainlist.org/?search=${chainId}&testnets=true`,
    checkedAt: new Date().toISOString(),
  });
});

// POST /api/rpc/registry/validate
chainRegistryRouter.post('/validate', (req: Request, res: Response) => {
  const ecosystem = req.body?.ecosystem === 'cosmos' ? 'cosmos' : 'evm';
  if (ecosystem === 'cosmos') {
    const report = validateCosmosBundle(req.body?.chainJson || {}, req.body?.assetListJson || {});
    return res.json({ success: true, ecosystem: 'cosmos', report });
  }
  const report = validateEip155ChainJson(req.body?.chainJson || req.body || {});
  return res.json({ success: true, ecosystem: 'evm', report });
});

// POST /api/rpc/registry/validate-rpc (SSRF-safe live eth_chainId check for ethereum-lists/chains PR CI)
chainRegistryRouter.post('/validate-rpc', async (req: Request, res: Response) => {
  const rpcUrl = String(req.body?.rpcUrl || '').trim();
  const expectedChainId = sanitizeChainIdInt(req.body?.expectedChainId);
  if (!rpcUrl || !expectedChainId) {
    return res.status(400).json({ success: false, error: 'rpcUrl and positive integer expectedChainId are required.' });
  }
  if (!isAllowedPublicHttpsEndpoint(rpcUrl)) {
    return res.status(400).json({
      success: false,
      reachable: false,
      matchesChainId: false,
      error:
        'ethereum-lists/chains requires a public HTTPS RPC URL (localhost, private IPs, and non-HTTPS URLs are blocked for CI and SSRF protection).',
    });
  }

  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7500);
  try {
    const resp = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: [] }),
      signal: controller.signal,
    });
    const text = await resp.text();
    const latencyMs = Date.now() - started;
    if (text.trim().startsWith('<')) {
      return res.status(200).json({
        success: false,
        reachable: false,
        matchesChainId: false,
        latencyMs,
        error: 'Endpoint returned HTML instead of JSON-RPC 2.0 (often an auth/preview redirect such as ais-dev-*).',
      });
    }
    const parsed = JSON.parse(text);
    const returnedHex = String(parsed?.result || '').trim();
    const returnedInt = /^0x[0-9a-f]+$/i.test(returnedHex) ? parseInt(returnedHex, 16) : null;
    const matches = returnedInt === expectedChainId;
    return res.json({
      success: matches,
      reachable: resp.ok && Boolean(returnedHex),
      matchesChainId: matches,
      latencyMs,
      expectedChainId,
      expectedChainIdHex: '0x' + expectedChainId.toString(16),
      returnedChainId: returnedInt,
      returnedChainIdHex: returnedHex || null,
      error: matches
        ? undefined
        : returnedInt !== null
          ? `RPC responded with chainId ${returnedInt} (${returnedHex}), expected ${expectedChainId}.`
          : parsed?.error?.message || 'RPC did not return a valid eth_chainId hex value.',
    });
  } catch (err: any) {
    return res.status(200).json({
      success: false,
      reachable: false,
      matchesChainId: false,
      latencyMs: Date.now() - started,
      error: err?.name === 'AbortError' ? 'RPC request timed out after 7.5s.' : err?.message || 'RPC probe failed.',
    });
  } finally {
    clearTimeout(timer);
  }
});

// POST /api/rpc/registry/github/fork
chainRegistryRouter.post('/github/fork', async (req: Request, res: Response) => {
  const ecosystem = req.body?.ecosystem === 'cosmos' ? 'cosmos' : 'evm';
  const targetRepo = ecosystem === 'cosmos' ? 'cosmos/chain-registry' : 'ethereum-lists/chains';
  const token = readGithubToken(req);
  if (!token) {
    return res.status(401).json({
      success: false,
      requiresToken: true,
      forkUrl: `https://github.com/${targetRepo}/fork`,
      error:
        'Provide a GitHub Personal Access Token (with public_repo scope) in the X-GitHub-Token header or configure GITHUB_TOKEN on the server to fork automatically. You can also fork manually using the link provided.',
    });
  }

  const forkRes = await githubFetch(`https://api.github.com/repos/${targetRepo}/forks`, token, {
    method: 'POST',
    body: JSON.stringify({}),
  });

  if (!forkRes.ok) {
    return res.status(forkRes.status || 502).json({
      success: false,
      targetRepo,
      error: forkRes.data?.message || `GitHub fork failed (HTTP ${forkRes.status})`,
    });
  }

  return res.status(200).json({
    success: true,
    targetRepo,
    forkFullName: forkRes.data?.full_name,
    forkUrl: forkRes.data?.html_url,
    defaultBranch: forkRes.data?.default_branch || 'master',
  });
});

// POST /api/rpc/registry/github/submit-pr
chainRegistryRouter.post('/github/submit-pr', async (req: Request, res: Response) => {
  const ecosystem = req.body?.ecosystem === 'cosmos' ? 'cosmos' : 'evm';
  const targetRepo = ecosystem === 'cosmos' ? 'cosmos/chain-registry' : 'ethereum-lists/chains';

  // Validate strictly BEFORE touching GitHub
  const filesToCommit: Array<{ path: string; content: string }> = [];
  let branchName = '';
  let prTitle = '';
  let prBody = '';

  if (ecosystem === 'cosmos') {
    const chainJson = req.body?.chainJson;
    const assetListJson = req.body?.assetListJson;
    const report = validateCosmosBundle(chainJson || {}, assetListJson || {});
    if (!report.valid) {
      return res.status(400).json({ success: false, error: 'Cosmos metadata failed validation.', report });
    }
    const cleanName = String(chainJson.chain_name).toLowerCase().replace(/[^a-z0-9]/g, '');
    const dir = chainJson.network_type === 'testnet' ? `testnets/${cleanName}` : cleanName;
    filesToCommit.push(
      { path: `${dir}/chain.json`, content: JSON.stringify(chainJson, null, 2) + '\n' },
      { path: `${dir}/assetlist.json`, content: JSON.stringify(assetListJson, null, 2) + '\n' }
    );
    branchName = `add-${cleanName}-${Date.now().toString(36)}`;
    prTitle = `Add ${chainJson.pretty_name || cleanName}`;
    prBody = `Adds \`${dir}/chain.json\` and \`${dir}/assetlist.json\` validated via Kronos Apex Chain Registry Builder.`;
  } else {
    const chainJson = req.body?.chainJson;
    const report = validateEip155ChainJson(chainJson || {});
    if (!report.valid) {
      return res.status(400).json({ success: false, error: 'EIP-155 chain JSON failed schema validation.', report });
    }
    const chainId = sanitizeChainIdInt(chainJson.chainId)!;
    const filePath = buildEip155Filename(chainId);
    filesToCommit.push({ path: filePath, content: JSON.stringify(chainJson, null, 2) + '\n' });
    branchName = `add-eip155-${chainId}-${Date.now().toString(36)}`;
    prTitle = `Add EIP-155 chain ${chainId} (${chainJson.name})`;
    prBody = `Adds \`${filePath}\` for **${chainJson.name}** (chainId \`${chainId}\` / \`0x${chainId.toString(16)}\`).\n\n- Native currency: ${chainJson.nativeCurrency.name} (${chainJson.nativeCurrency.symbol})\n- Info URL: ${chainJson.infoURL}\n- RPC: ${chainJson.rpc.join(', ')}`;
  }

  const token = readGithubToken(req);
  if (!token) {
    return res.status(401).json({
      success: false,
      requiresToken: true,
      targetRepo,
      files: filesToCommit.map((f) => f.path),
      compareUrl: `https://github.com/${targetRepo}/pulls`,
      error:
        'A GitHub Personal Access Token (public_repo scope) is required to automatically fork, commit, and open the PR. Download the JSON files or copy the gh CLI script to submit manually.',
    });
  }

  // 1. Resolve authenticated GitHub user
  const userRes = await githubFetch('https://api.github.com/user', token);
  if (!userRes.ok || !userRes.data?.login) {
    return res.status(401).json({ success: false, error: userRes.data?.message || 'Invalid GitHub token.' });
  }
  const login = String(userRes.data.login);

  // 2. Ensure fork exists
  const forkRes = await githubFetch(`https://api.github.com/repos/${targetRepo}/forks`, token, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  if (!forkRes.ok) {
    return res.status(forkRes.status || 502).json({
      success: false,
      error: forkRes.data?.message || `Could not fork ${targetRepo}.`,
    });
  }
  const baseBranch = String(forkRes.data?.default_branch || 'master');
  const forkFullName = `${login}/${targetRepo.split('/')[1]}`;

  // 3. Get base ref SHA from upstream (retry brief moment if fork is still initializing)
  const upstreamRef = await githubFetch(
    `https://api.github.com/repos/${targetRepo}/git/ref/heads/${encodeURIComponent(baseBranch)}`,
    token
  );
  if (!upstreamRef.ok || !upstreamRef.data?.object?.sha) {
    return res.status(502).json({
      success: false,
      error: upstreamRef.data?.message || `Could not read ${targetRepo}:${baseBranch} ref SHA.`,
    });
  }
  const baseSha = String(upstreamRef.data.object.sha);

  // 4. Create new branch on the user's fork
  const branchRes = await githubFetch(`https://api.github.com/repos/${forkFullName}/git/refs`, token, {
    method: 'POST',
    body: JSON.stringify({ ref: `refs/heads/${branchName}`, sha: baseSha }),
  });
  if (!branchRes.ok) {
    return res.status(branchRes.status || 502).json({
      success: false,
      error: branchRes.data?.message || `Could not create branch ${branchName} on ${forkFullName}.`,
    });
  }

  // 5. Commit each validated JSON file
  for (const file of filesToCommit) {
    const putRes = await githubFetch(
      `https://api.github.com/repos/${forkFullName}/contents/${file.path}`,
      token,
      {
        method: 'PUT',
        body: JSON.stringify({
          message: `${prTitle}: ${file.path}`,
          content: Buffer.from(file.content, 'utf8').toString('base64'),
          branch: branchName,
        }),
      }
    );
    if (!putRes.ok) {
      return res.status(putRes.status || 502).json({
        success: false,
        error: putRes.data?.message || `Failed committing ${file.path} to ${forkFullName}.`,
      });
    }
  }

  // 6. Open PR against upstream base branch
  const prRes = await githubFetch(`https://api.github.com/repos/${targetRepo}/pulls`, token, {
    method: 'POST',
    body: JSON.stringify({
      title: prTitle,
      head: `${login}:${branchName}`,
      base: baseBranch,
      body: prBody,
    }),
  });
  if (!prRes.ok) {
    return res.status(prRes.status || 502).json({
      success: false,
      error: prRes.data?.message || 'Branch committed on fork, but opening PR failed.',
      compareUrl: `https://github.com/${targetRepo}/compare/${baseBranch}...${login}:${branchName}?expand=1`,
    });
  }

  return res.status(201).json({
    success: true,
    targetRepo,
    forkUrl: `https://github.com/${forkFullName}`,
    branch: branchName,
    prNumber: prRes.data?.number,
    prUrl: prRes.data?.html_url,
  });
});
