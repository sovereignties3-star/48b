export type ChainStackPreset =
  | 'custom-evm'
  | 'op-stack'
  | 'arbitrum-orbit'
  | 'avalanche-l1'
  | 'polygon-cdk'
  | 'cosmos';

export interface Eip155Explorer {
  name: string;
  url: string;
  standard?: string;
  icon?: string;
}

export interface Eip155ChainJson {
  name: string;
  chain: string;
  network?: string;
  rpc: string[];
  faucets: string[];
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  infoURL: string;
  shortName: string;
  chainId: number;
  networkId: number;
  slip44?: number;
  explorers?: Eip155Explorer[];
}

export interface Eip155DraftInput {
  chainId: number | string;
  networkId?: number | string;
  name: string;
  shortName: string;
  chain: string;
  network?: string;
  rpc: string[];
  faucets?: string[];
  nativeCurrencyName: string;
  nativeCurrencySymbol: string;
  nativeCurrencyDecimals?: number | string;
  infoURL: string;
  explorerName?: string;
  explorerUrl?: string;
  explorerStandard?: string;
  slip44?: number | string;
}

export interface ValidationIssue {
  field: string;
  severity: 'error' | 'warning';
  message: string;
}

export interface ValidationReport {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  filename: string;
}

export interface CosmosDraftInput {
  chainName: string;
  prettyName: string;
  chainId: string;
  bech32Prefix: string;
  networkType?: 'mainnet' | 'testnet';
  baseDenom: string;
  displayDenom: string;
  symbol: string;
  exponent?: number;
  rpcUrl: string;
  restUrl: string;
  website?: string;
  daemonName?: string;
  slip44?: number;
}

export interface ChainListEntry {
  name: string;
  chain: string;
  chainId: number;
  networkId?: number;
  shortName?: string;
  nativeCurrency: { name: string; symbol: string; decimals: number };
  rpc: string[];
  faucets?: string[];
  infoURL?: string;
  explorers?: Eip155Explorer[];
  testnet?: boolean;
}

export function sanitizeChainIdInt(raw: unknown): number | null {
  const str = String(raw ?? '').trim();
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  return num;
}

export function buildEip155Filename(chainId: number | string): string {
  const clean = sanitizeChainIdInt(chainId);
  if (!clean) {
    throw new Error('chainId must be a positive integer');
  }
  return `_data/chains/eip155-${clean}.json`;
}

export function isTestnetChainEntry(entry: Partial<ChainListEntry>): boolean {
  if (entry.testnet === true) return true;
  const hay = `${entry.name || ''} ${entry.chain || ''} ${entry.shortName || ''}`.toLowerCase();
  if (/\b(testnet|sepolia|holesky|goerli|mumbai|amoy|fuji|alfajores|devnet|berachain bera testnet)\b/.test(hay)) {
    return true;
  }
  if (Array.isArray(entry.faucets) && entry.faucets.length > 0 && /test|faucet/i.test(entry.name || '')) {
    return true;
  }
  return false;
}

export function isSafeHttpOrWsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'wss:' ||
      parsed.protocol === 'ws:'
    );
  } catch {
    return false;
  }
}

export function isPrivateOrPreviewRpcHost(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^ais-dev-/.test(host) ||
      /^ais-pre-/.test(host)
    );
  } catch {
    return false;
  }
}

export function isAllowedPublicHttpsEndpoint(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
      host.includes(':')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function buildEip155ChainJson(input: Eip155DraftInput): Eip155ChainJson {
  const chainId = sanitizeChainIdInt(input.chainId) ?? 7773001;
  const networkId = sanitizeChainIdInt(input.networkId) ?? chainId;
  const decimalsNum = Number(input.nativeCurrencyDecimals ?? 18);
  const decimals = Number.isFinite(decimalsNum) ? Math.min(18, Math.max(0, Math.trunc(decimalsNum))) : 18;
  const rpc = (input.rpc || []).map((u) => u.trim()).filter(Boolean);
  const faucets = (input.faucets || []).map((u) => u.trim()).filter(Boolean);
  const slip44Num = input.slip44 !== undefined && String(input.slip44).trim() !== '' ? Number(input.slip44) : undefined;

  const doc: Eip155ChainJson = {
    name: String(input.name || '').trim(),
    chain: String(input.chain || '').trim().toUpperCase(),
    network: String(input.network || 'mainnet').trim().toLowerCase(),
    rpc,
    faucets,
    nativeCurrency: {
      name: String(input.nativeCurrencyName || '').trim(),
      symbol: String(input.nativeCurrencySymbol || '').trim().toUpperCase(),
      decimals,
    },
    infoURL: String(input.infoURL || '').trim(),
    shortName: String(input.shortName || '').trim().toLowerCase().replace(/[^a-z0-9-_]/g, ''),
    chainId,
    networkId,
  };

  if (slip44Num !== undefined && Number.isSafeInteger(slip44Num) && slip44Num >= 0) {
    doc.slip44 = slip44Num;
  }

  const expUrl = String(input.explorerUrl || '').trim();
  if (expUrl) {
    doc.explorers = [
      {
        name: String(input.explorerName || `${doc.name || 'Chain'} Explorer`).trim(),
        url: expUrl,
        standard: String(input.explorerStandard || 'EIP3091').trim() || 'EIP3091',
      },
    ];
  }

  return doc;
}

export function validateEip155ChainJson(doc: Partial<Eip155ChainJson>): ValidationReport {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const chainId = sanitizeChainIdInt(doc.chainId);
  if (!chainId) {
    errors.push({ field: 'chainId', severity: 'error', message: 'chainId must be a positive integer.' });
  }
  const networkId = sanitizeChainIdInt(doc.networkId);
  if (!networkId) {
    errors.push({ field: 'networkId', severity: 'error', message: 'networkId must be a positive integer.' });
  } else if (chainId && networkId !== chainId) {
    warnings.push({
      field: 'networkId',
      severity: 'warning',
      message: 'networkId normally matches chainId for EIP-155 chains.',
    });
  }

  if (!doc.name || typeof doc.name !== 'string' || doc.name.trim().length < 2) {
    errors.push({ field: 'name', severity: 'error', message: 'name is required (at least 2 characters).' });
  }
  if (!doc.shortName || typeof doc.shortName !== 'string' || !/^[a-zA-Z0-9-_]{2,64}$/.test(doc.shortName.trim())) {
    errors.push({
      field: 'shortName',
      severity: 'error',
      message: 'shortName must be 2–64 alphanumeric characters (hyphens/underscores allowed, no spaces).',
    });
  }
  if (!doc.chain || typeof doc.chain !== 'string' || doc.chain.trim().length < 2) {
    errors.push({ field: 'chain', severity: 'error', message: 'chain identifier is required (e.g. JOC3, ETH, OP).' });
  }

  if (!Array.isArray(doc.rpc) || doc.rpc.length === 0) {
    errors.push({ field: 'rpc', severity: 'error', message: 'At least one working public RPC URL is required.' });
  } else {
    doc.rpc.forEach((url, idx) => {
      if (typeof url !== 'string' || !isSafeHttpOrWsUrl(url)) {
        errors.push({
          field: `rpc[${idx}]`,
          severity: 'error',
          message: `RPC URL "${String(url)}" must use https://, http://, wss://, or ws://.`,
        });
      } else if (isPrivateOrPreviewRpcHost(url)) {
        warnings.push({
          field: `rpc[${idx}]`,
          severity: 'warning',
          message: `RPC URL "${url}" points to localhost or an auth-gated preview host. ethereum-lists/chains CI requires a public, cookie-less HTTPS RPC endpoint.`,
        });
      } else if (url.trim().startsWith('http://')) {
        warnings.push({
          field: `rpc[${idx}]`,
          severity: 'warning',
          message: `RPC URL "${url}" uses plain HTTP. Wallets and ChainList strongly require HTTPS.`,
        });
      }
    });
  }

  if (!Array.isArray(doc.faucets)) {
    errors.push({ field: 'faucets', severity: 'error', message: 'faucets must be an array (use [] for mainnets).' });
  } else {
    doc.faucets.forEach((f, idx) => {
      if (typeof f !== 'string' || !/^https?:\/\//i.test(f.trim())) {
        errors.push({ field: `faucets[${idx}]`, severity: 'error', message: `Faucet URL "${String(f)}" must be http(s)://.` });
      }
    });
    if (doc.network === 'testnet' && doc.faucets.length === 0) {
      warnings.push({
        field: 'faucets',
        severity: 'warning',
        message: 'Testnet entries should list at least one faucet URL so developers can obtain gas.',
      });
    }
  }

  const nc = doc.nativeCurrency;
  if (!nc || typeof nc !== 'object') {
    errors.push({ field: 'nativeCurrency', severity: 'error', message: 'nativeCurrency object is required.' });
  } else {
    if (!nc.name || !nc.name.trim()) {
      errors.push({ field: 'nativeCurrency.name', severity: 'error', message: 'nativeCurrency.name is required.' });
    }
    if (!nc.symbol || !/^[A-Za-z0-9]{1,12}$/.test(nc.symbol.trim())) {
      errors.push({
        field: 'nativeCurrency.symbol',
        severity: 'error',
        message: 'nativeCurrency.symbol must be 1–12 alphanumeric characters.',
      });
    }
    if (typeof nc.decimals !== 'number' || !Number.isInteger(nc.decimals) || nc.decimals < 0 || nc.decimals > 18) {
      errors.push({
        field: 'nativeCurrency.decimals',
        severity: 'error',
        message: 'nativeCurrency.decimals must be an integer between 0 and 18.',
      });
    }
  }

  if (!doc.infoURL || typeof doc.infoURL !== 'string' || !/^https?:\/\//i.test(doc.infoURL.trim())) {
    errors.push({ field: 'infoURL', severity: 'error', message: 'infoURL must be a valid http(s):// URL.' });
  }

  if (doc.explorers !== undefined) {
    if (!Array.isArray(doc.explorers)) {
      errors.push({ field: 'explorers', severity: 'error', message: 'explorers must be an array.' });
    } else {
      doc.explorers.forEach((exp, idx) => {
        if (!exp?.name || !exp.name.trim()) {
          errors.push({ field: `explorers[${idx}].name`, severity: 'error', message: 'Explorer name is required.' });
        }
        if (!exp?.url || !/^https?:\/\//i.test(exp.url.trim())) {
          errors.push({ field: `explorers[${idx}].url`, severity: 'error', message: 'Explorer URL must be http(s)://.' });
        }
        if (exp?.standard && exp.standard !== 'EIP3091' && exp.standard !== 'none') {
          warnings.push({
            field: `explorers[${idx}].standard`,
            severity: 'warning',
            message: `Explorer standard "${exp.standard}" is non-standard; ethereum-lists/chains expects "EIP3091" or "none".`,
          });
        }
      });
    }
  } else {
    warnings.push({
      field: 'explorers',
      severity: 'warning',
      message: 'Adding a block explorer (EIP3091) is strongly recommended for wallet UX.',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    filename: chainId ? `_data/chains/eip155-${chainId}.json` : '_data/chains/eip155-<chainId>.json',
  };
}

export function buildCosmosChainJson(input: CosmosDraftInput) {
  const chainName = String(input.chainName || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const prefix = String(input.bech32Prefix || chainName).trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const baseDenom = String(input.baseDenom || `u${prefix}`).trim();
  const networkType = input.networkType === 'testnet' ? 'testnet' : 'mainnet';
  const slip44 = Number.isInteger(input.slip44) ? input.slip44 : 118;

  return {
    $schema: networkType === 'testnet' ? '../../chain.schema.json' : '../chain.schema.json',
    chain_name: chainName,
    status: 'live',
    network_type: networkType,
    website: String(input.website || '').trim(),
    pretty_name: String(input.prettyName || chainName).trim(),
    chain_id: String(input.chainId || `${chainName}-1`).trim(),
    bech32_prefix: prefix,
    daemon_name: String(input.daemonName || `${chainName}d`).trim(),
    node_home: `$HOME/.${chainName}`,
    key_algos: ['secp256k1'],
    slip44,
    fees: {
      fee_tokens: [
        {
          denom: baseDenom,
          fixed_min_gas_price: 0.005,
          low_gas_price: 0.01,
          average_gas_price: 0.025,
          high_gas_price: 0.04,
        },
      ],
    },
    apis: {
      rpc: input.rpcUrl ? [{ address: input.rpcUrl.trim(), provider: input.prettyName || chainName }] : [],
      rest: input.restUrl ? [{ address: input.restUrl.trim(), provider: input.prettyName || chainName }] : [],
    },
    explorers: [],
  };
}

export function buildCosmosAssetListJson(input: CosmosDraftInput) {
  const chainName = String(input.chainName || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const baseDenom = String(input.baseDenom || `u${chainName}`).trim();
  const displayDenom = String(input.displayDenom || input.symbol || chainName).trim().toLowerCase();
  const symbol = String(input.symbol || displayDenom).trim().toUpperCase();
  const exponent = Number.isInteger(input.exponent) ? Number(input.exponent) : 6;
  const networkType = input.networkType === 'testnet' ? 'testnet' : 'mainnet';

  return {
    $schema: networkType === 'testnet' ? '../../assetlist.schema.json' : '../assetlist.schema.json',
    chain_name: chainName,
    assets: [
      {
        description: `The native utility token of ${input.prettyName || chainName}.`,
        denom_units: [
          { denom: baseDenom, exponent: 0 },
          { denom: displayDenom, exponent },
        ],
        base: baseDenom,
        name: input.prettyName || symbol,
        display: displayDenom,
        symbol,
      },
    ],
  };
}

export function validateCosmosBundle(
  chainJson: Record<string, any>,
  assetListJson: Record<string, any>
): ValidationReport {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (!chainJson?.chain_name || !/^[a-z0-9]+$/.test(String(chainJson.chain_name))) {
    errors.push({ field: 'chain_name', severity: 'error', message: 'chain_name must be lowercase alphanumeric only.' });
  }
  if (!chainJson?.chain_id || !String(chainJson.chain_id).trim()) {
    errors.push({ field: 'chain_id', severity: 'error', message: 'chain_id is required.' });
  }
  if (!chainJson?.bech32_prefix || !/^[a-z0-9]+$/.test(String(chainJson.bech32_prefix))) {
    errors.push({ field: 'bech32_prefix', severity: 'error', message: 'bech32_prefix must be lowercase alphanumeric.' });
  }
  if (!Array.isArray(chainJson?.apis?.rpc) || chainJson.apis.rpc.length === 0) {
    warnings.push({ field: 'apis.rpc', severity: 'warning', message: 'Add at least one public Tendermint/CometBFT RPC URL.' });
  }
  if (!Array.isArray(chainJson?.apis?.rest) || chainJson.apis.rest.length === 0) {
    warnings.push({ field: 'apis.rest', severity: 'warning', message: 'Add at least one public LCD/REST API URL.' });
  }
  if (!Array.isArray(assetListJson?.assets) || assetListJson.assets.length === 0) {
    errors.push({ field: 'assets', severity: 'error', message: 'assetlist.json must include at least one native asset.' });
  }
  const basePath = chainJson?.network_type === 'testnet' ? `testnets/${chainJson?.chain_name}` : String(chainJson?.chain_name || '<chain>');
  return {
    valid: errors.length === 0,
    errors,
    warnings,
    filename: `${basePath}/chain.json + assetlist.json`,
  };
}

export function buildWalletAddParamsFromChainList(entry: ChainListEntry) {
  const cleanRpcUrls = (entry.rpc || [])
    .filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u) && !u.includes('${'))
    .slice(0, 5);
  const explorerUrls = (entry.explorers || [])
    .map((e) => e.url)
    .filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u))
    .slice(0, 3);

  return {
    chainId: '0x' + entry.chainId.toString(16),
    chainName: entry.name,
    nativeCurrency: {
      name: entry.nativeCurrency?.name || 'Ether',
      symbol: entry.nativeCurrency?.symbol || 'ETH',
      decimals: entry.nativeCurrency?.decimals ?? 18,
    },
    rpcUrls: cleanRpcUrls,
    ...(explorerUrls.length ? { blockExplorerUrls: explorerUrls } : {}),
  };
}

export function getEvmStackPreset(preset: Exclude<ChainStackPreset, 'cosmos'>, originUrl: string): Eip155DraftInput {
  const safeOrigin = (originUrl || 'https://aibanking.dev').replace(/\/$/, '');
  switch (preset) {
    case 'op-stack':
      return {
        chainId: 7773001,
        networkId: 7773001,
        name: 'Kronos OP Stack Rollup',
        shortName: 'kronosop',
        chain: 'JOC3',
        network: 'mainnet',
        rpc: [`${safeOrigin}/rpc`],
        faucets: [],
        nativeCurrencyName: 'Sovereign Global Wealth Token',
        nativeCurrencySymbol: 'JOC3',
        nativeCurrencyDecimals: 18,
        infoURL: safeOrigin,
        explorerName: 'Kronos OP Explorer',
        explorerUrl: `${safeOrigin}/explorer`,
        explorerStandard: 'EIP3091',
        slip44: 60,
      };
    case 'arbitrum-orbit':
      return {
        chainId: 7773001,
        networkId: 7773001,
        name: 'Kronos Arbitrum Orbit L3',
        shortName: 'kronosorbit',
        chain: 'JOC3',
        network: 'testnet',
        rpc: [`${safeOrigin}/rpc`],
        faucets: [`${safeOrigin}/api/rpc/wallet/fund`],
        nativeCurrencyName: 'Sovereign Global Wealth Token',
        nativeCurrencySymbol: 'JOC3',
        nativeCurrencyDecimals: 18,
        infoURL: safeOrigin,
        explorerName: 'Kronos Orbit Explorer',
        explorerUrl: `${safeOrigin}/explorer`,
        explorerStandard: 'EIP3091',
        slip44: 1,
      };
    case 'avalanche-l1':
      return {
        chainId: 7773001,
        networkId: 7773001,
        name: 'Kronos Avalanche L1 Subnet',
        shortName: 'kronosavax',
        chain: 'JOC3',
        network: 'mainnet',
        rpc: [`${safeOrigin}/rpc`],
        faucets: [],
        nativeCurrencyName: 'Sovereign Global Wealth Token',
        nativeCurrencySymbol: 'JOC3',
        nativeCurrencyDecimals: 18,
        infoURL: safeOrigin,
        explorerName: 'Kronos Subnet Explorer',
        explorerUrl: `${safeOrigin}/explorer`,
        explorerStandard: 'EIP3091',
      };
    case 'polygon-cdk':
      return {
        chainId: 7773001,
        networkId: 7773001,
        name: 'Kronos Polygon CDK zkEVM',
        shortName: 'kronoscdk',
        chain: 'JOC3',
        network: 'mainnet',
        rpc: [`${safeOrigin}/rpc`],
        faucets: [],
        nativeCurrencyName: 'Sovereign Global Wealth Token',
        nativeCurrencySymbol: 'JOC3',
        nativeCurrencyDecimals: 18,
        infoURL: safeOrigin,
        explorerName: 'Kronos zkEVM Explorer',
        explorerUrl: `${safeOrigin}/explorer`,
        explorerStandard: 'EIP3091',
      };
    default:
      return {
        chainId: 7773001,
        networkId: 7773001,
        name: 'SovereignGlobalWealthChain / Kronos Apex',
        shortName: 'joc3',
        chain: 'JOC3',
        network: 'mainnet',
        rpc: [`${safeOrigin}/rpc`],
        faucets: [],
        nativeCurrencyName: 'Sovereign Global Wealth Token',
        nativeCurrencySymbol: 'JOC3',
        nativeCurrencyDecimals: 18,
        infoURL: safeOrigin,
        explorerName: 'SovereignGlobalWealthChain Explorer',
        explorerUrl: `${safeOrigin}/explorer`,
        explorerStandard: 'EIP3091',
      };
  }
}

export function buildRegistryCliCommands(params: {
  ecosystem: 'evm' | 'cosmos';
  chainId?: number;
  chainName?: string;
  networkType?: 'mainnet' | 'testnet';
}): string {
  if (params.ecosystem === 'cosmos') {
    const clean = String(params.chainName || 'kronos').toLowerCase().replace(/[^a-z0-9]/g, '');
    const dir = params.networkType === 'testnet' ? `testnets/${clean}` : clean;
    return [
      `# 1. Fork & clone cosmos/chain-registry`,
      `gh repo fork cosmos/chain-registry --clone`,
      `cd chain-registry`,
      `git checkout -b add-${clean}`,
      `# 2. Place your chain.json and assetlist.json`,
      `mkdir -p ${dir}`,
      `cp ~/Downloads/chain.json ~/Downloads/assetlist.json ${dir}/`,
      `# 3. Validate, commit, push, and open PR`,
      `git add ${dir}/chain.json ${dir}/assetlist.json`,
      `git commit -m "Add ${clean} chain metadata"`,
      `git push -u origin add-${clean}`,
      `gh pr create --repo cosmos/chain-registry --base master --title "Add ${clean}" --body "Registering ${clean} metadata and native asset."`,
    ].join('\n');
  }

  const cid = sanitizeChainIdInt(params.chainId) ?? 7773001;
  return [
    `# 1. Fork & clone ethereum-lists/chains`,
    `gh repo fork ethereum-lists/chains --clone`,
    `cd chains`,
    `git checkout -b add-eip155-${cid}`,
    `# 2. Place your downloaded eip155-${cid}.json file`,
    `cp ~/Downloads/eip155-${cid}.json _data/chains/eip155-${cid}.json`,
    `# 3. Commit, push, and open PR to master`,
    `git add _data/chains/eip155-${cid}.json`,
    `git commit -m "Add EIP-155 chain ${cid}"`,
    `git push -u origin add-eip155-${cid}`,
    `gh pr create --repo ethereum-lists/chains --base master --title "Add eip155-${cid}" --body "Adds _data/chains/eip155-${cid}.json with validated RPC and metadata."`,
  ].join('\n');
}
