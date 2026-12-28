import { AbiCoder, Interface, keccak256, toUtf8Bytes, getAddress, isAddress } from 'ethers';

export const SOVEREIGN_CHAIN_ID = 7773001;
export const SOVEREIGN_CHAIN_ID_HEX = '0x' + SOVEREIGN_CHAIN_ID.toString(16); // 0x769b49
export const SOVEREIGN_CHAIN_NAME = 'SovereignGlobalWealthChain / Kronos Apex';
export const SOVEREIGN_NATIVE_SYMBOL = 'JOC3';
export const SOVEREIGN_NATIVE_NAME = 'Sovereign Global Wealth Token';

export const JOC3_CONTRACT_ADDRESS = '0x86b84Faaa0Ec1aBa8Bc5EEbB759B81DDf5C7590F';
export const SUSD_CONTRACT_ADDRESS = '0x5D00000000000000000000000000000000000001';
export const WETH_CONTRACT_ADDRESS = '0xE700000000000000000000000000000000000002';
export const ROUTER_CONTRACT_ADDRESS = '0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D';
export const JOC3_SUSD_PAIR_ADDRESS = '0x9900000000000000000000000000000000000001';
export const JOC3_WETH_PAIR_ADDRESS = '0x9900000000000000000000000000000000000002';
export const ORACLE_CONTRACT_ADDRESS = '0x04Ac1e0000000000000000000000000000000003';
export const TREASURY_VAULT_ADDRESS = '0x71C8360E34bb6F0f01344428b715C8271eD8b4e7';

export const DEFAULT_ETH_USD_PRICE = 3250.0;

// Minimal valid runtime bytecode marker returned by eth_getCode for registered contracts
export const CONTRACT_RUNTIME_BYTECODE =
  '0x6080604052600436106100415760003560e01c806306fdde031461004657806370a0823114610064575b600080fd';

export interface RegisteredToken {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  totalSupplyRaw: string; // integer string in smallest unit (wei)
  totalSupplyFormatted: string;
  balances: Record<string, string>; // lowercase address -> wei string
  allowances?: Record<string, Record<string, string>>; // ownerLower -> spenderLower -> wei string
  owner?: string;
  maxSupplyRaw?: string | null; // null/undefined = uncapped
  mintable?: boolean;
  burnable?: boolean;
  pausable?: boolean;
  paused?: boolean;
  logoURI?: string;
  creator: string;
  createdAt: string;
  backedByLedger: boolean;
  description?: string;
}

export interface LiquidityPool {
  id: string;
  pairAddress: string;
  token0: string; // checksummed address
  token1: string; // checksummed address
  reserve0Raw: string;
  reserve1Raw: string;
  feeBps: number; // e.g., 30 = 0.30%
  updatedAt: string;
}

export interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: unknown[];
}

export interface JsonRpcErrorObject {
  code: number;
  message: string;
  data?: unknown;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: JsonRpcErrorObject;
}

export const JSON_RPC_ERRORS = {
  PARSE_ERROR: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL_ERROR: -32603,
  EXECUTION_ERROR: -32000,
} as const;

export const ERC20_IFACE = new Interface([
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address owner) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function transfer(address to, uint256 value) returns (bool)',
  'function transferFrom(address from, address to, uint256 value) returns (bool)',
  'function approve(address spender, uint256 value) returns (bool)',
  'function mint(address to, uint256 amount) returns (bool)',
  'function burn(uint256 amount) returns (bool)',
  'function owner() view returns (address)',
  'function paused() view returns (bool)',
  'function cap() view returns (uint256)',
]);

export const PAIR_IFACE = new Interface([
  'function getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)',
  'function token0() view returns (address)',
  'function token1() view returns (address)',
]);

export const ROUTER_IFACE = new Interface([
  'function getAmountsOut(uint256 amountIn, address[] path) view returns (uint256[] amounts)',
  'function getAmountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut) pure returns (uint256 amountOut)',
]);

export const ORACLE_IFACE = new Interface([
  'function latestAnswer() view returns (int256)',
  'function decimals() view returns (uint8)',
  'function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
]);

export const TRANSFER_EVENT_TOPIC = keccak256(toUtf8Bytes('Transfer(address,address,uint256)'));
export const APPROVAL_EVENT_TOPIC = keccak256(toUtf8Bytes('Approval(address,address,uint256)'));
export const SWAP_EVENT_TOPIC = keccak256(
  toUtf8Bytes('Swap(address,uint256,uint256,uint256,uint256,address)')
);
export const RESERVE_PROOF_TOPIC = keccak256(
  toUtf8Bytes('ReserveProofUpdated(uint256,uint256,bytes32,uint256)')
);

export const abiCoder = AbiCoder.defaultAbiCoder();

export function makeJsonRpcResult(id: string | number | null, result: unknown): JsonRpcResponse {
  return { jsonrpc: '2.0', id: id ?? null, result };
}

export function makeJsonRpcError(
  id: string | number | null,
  code: number,
  message: string,
  data?: unknown
): JsonRpcResponse {
  const error: JsonRpcErrorObject = { code, message };
  if (data !== undefined) error.data = data;
  return { jsonrpc: '2.0', id: id ?? null, error };
}

export function normalizeHexAddress(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!isAddress(trimmed)) return null;
  return getAddress(trimmed);
}

export function parseTokenUnits(amountStr: string | number, decimals: number = 18): bigint {
  const clean = String(amountStr ?? '0').trim();
  if (!/^\d+(\.\d+)?$/.test(clean)) {
    throw new Error(`Invalid numeric token amount: ${clean}`);
  }
  const [whole, frac = ''] = clean.split('.');
  const paddedFrac = frac.slice(0, decimals).padEnd(decimals, '0');
  return BigInt(whole) * BigInt(10) ** BigInt(decimals) + BigInt(paddedFrac || '0');
}

export function formatTokenUnits(raw: bigint | string, decimals: number = 18, maxFrac: number = 6): string {
  const val = typeof raw === 'bigint' ? raw : BigInt(raw || '0');
  const negative = val < 0n;
  const abs = negative ? -val : val;
  const base = BigInt(10) ** BigInt(decimals);
  const whole = abs / base;
  const rem = abs % base;
  if (decimals === 0 || rem === 0n) {
    return `${negative ? '-' : ''}${whole.toString()}`;
  }
  const fracStr = rem.toString().padStart(decimals, '0').slice(0, maxFrac).replace(/0+$/, '');
  return `${negative ? '-' : ''}${whole.toString()}${fracStr ? '.' + fracStr : ''}`;
}

export function toQuantityHex(value: bigint | number): string {
  const b = typeof value === 'bigint' ? value : BigInt(Math.max(0, Math.trunc(value)));
  return '0x' + b.toString(16);
}

export function isSafeLogoUri(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.length > 512) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getTokenAllowance(token: RegisteredToken, owner: string, spender: string): bigint {
  const o = owner.toLowerCase();
  const s = spender.toLowerCase();
  const val = token.allowances?.[o]?.[s];
  return val ? BigInt(val) : 0n;
}

export type TokenLifecycleResult =
  | { ok: true; newTotalSupplyRaw?: string; newBalanceRaw?: string; newAllowanceRaw?: string; paused?: boolean }
  | { ok: false; error: string };

export function applyTokenMint(
  token: RegisteredToken,
  to: string,
  amountRaw: bigint
): TokenLifecycleResult {
  if (token.mintable === false) {
    return { ok: false, error: `${token.symbol} is non-mintable` };
  }
  if (amountRaw <= 0n) {
    return { ok: false, error: 'Mint amount must be greater than zero' };
  }
  const currentSupply = BigInt(token.totalSupplyRaw || '0');
  const nextSupply = currentSupply + amountRaw;
  if (token.maxSupplyRaw) {
    const cap = BigInt(token.maxSupplyRaw);
    if (cap > 0n && nextSupply > cap) {
      return {
        ok: false,
        error: `Mint exceeds ${token.symbol} max supply cap (${formatTokenUnits(cap, token.decimals, 4)})`,
      };
    }
  }
  const toLower = to.toLowerCase();
  const nextBal = BigInt(token.balances[toLower] || '0') + amountRaw;
  token.totalSupplyRaw = nextSupply.toString();
  token.totalSupplyFormatted = formatTokenUnits(nextSupply, token.decimals, 4);
  token.balances[toLower] = nextBal.toString();
  return { ok: true, newTotalSupplyRaw: token.totalSupplyRaw, newBalanceRaw: nextBal.toString() };
}

export function applyTokenBurn(
  token: RegisteredToken,
  from: string,
  amountRaw: bigint
): TokenLifecycleResult {
  if (token.burnable === false) {
    return { ok: false, error: `${token.symbol} is non-burnable` };
  }
  if (amountRaw <= 0n) {
    return { ok: false, error: 'Burn amount must be greater than zero' };
  }
  const fromLower = from.toLowerCase();
  const currentBal = BigInt(token.balances[fromLower] || '0');
  if (currentBal < amountRaw) {
    return {
      ok: false,
      error: `Insufficient ${token.symbol} balance to burn (have ${formatTokenUnits(currentBal, token.decimals, 4)})`,
    };
  }
  const nextBal = currentBal - amountRaw;
  const currentSupply = BigInt(token.totalSupplyRaw || '0');
  const nextSupply = currentSupply > amountRaw ? currentSupply - amountRaw : 0n;
  token.balances[fromLower] = nextBal.toString();
  token.totalSupplyRaw = nextSupply.toString();
  token.totalSupplyFormatted = formatTokenUnits(nextSupply, token.decimals, 4);
  return { ok: true, newTotalSupplyRaw: token.totalSupplyRaw, newBalanceRaw: nextBal.toString() };
}

export function applyTokenTransfer(
  token: RegisteredToken,
  from: string,
  to: string,
  amountRaw: bigint
): TokenLifecycleResult {
  if (token.paused) {
    return { ok: false, error: `${token.symbol} transfers are currently paused` };
  }
  if (amountRaw <= 0n) {
    return { ok: false, error: 'Transfer amount must be greater than zero' };
  }
  const fromLower = from.toLowerCase();
  const toLower = to.toLowerCase();
  const senderBal = BigInt(token.balances[fromLower] || '0');
  if (senderBal < amountRaw) {
    return {
      ok: false,
      error: `ERC20: insufficient ${token.symbol} balance (have ${formatTokenUnits(senderBal, token.decimals, 4)})`,
    };
  }
  const nextSenderBal = senderBal - amountRaw;
  const nextRecipientBal = BigInt(token.balances[toLower] || '0') + amountRaw;
  token.balances[fromLower] = nextSenderBal.toString();
  token.balances[toLower] = nextRecipientBal.toString();
  return { ok: true, newBalanceRaw: nextSenderBal.toString() };
}

export function applyTokenApprove(
  token: RegisteredToken,
  owner: string,
  spender: string,
  amountRaw: bigint
): TokenLifecycleResult {
  if (amountRaw < 0n) {
    return { ok: false, error: 'Allowance amount cannot be negative' };
  }
  const ownerLower = owner.toLowerCase();
  const spenderLower = spender.toLowerCase();
  if (!token.allowances) {
    token.allowances = {};
  }
  if (!token.allowances[ownerLower]) {
    token.allowances[ownerLower] = {};
  }
  token.allowances[ownerLower][spenderLower] = amountRaw.toString();
  return { ok: true, newAllowanceRaw: amountRaw.toString() };
}

export function applyTokenTransferFrom(
  token: RegisteredToken,
  spender: string,
  from: string,
  to: string,
  amountRaw: bigint
): TokenLifecycleResult {
  if (token.paused) {
    return { ok: false, error: `${token.symbol} transfers are currently paused` };
  }
  if (amountRaw <= 0n) {
    return { ok: false, error: 'Transfer amount must be greater than zero' };
  }
  const allowed = getTokenAllowance(token, from, spender);
  if (allowed < amountRaw) {
    return {
      ok: false,
      error: `ERC20: insufficient allowance for ${token.symbol} (allowed ${formatTokenUnits(allowed, token.decimals, 4)})`,
    };
  }
  const transferRes = applyTokenTransfer(token, from, to, amountRaw);
  if (!transferRes.ok) return transferRes;

  const ownerLower = from.toLowerCase();
  const spenderLower = spender.toLowerCase();
  const remaining = allowed - amountRaw;
  if (!token.allowances) token.allowances = {};
  if (!token.allowances[ownerLower]) token.allowances[ownerLower] = {};
  token.allowances[ownerLower][spenderLower] = remaining.toString();
  return { ok: true, newBalanceRaw: transferRes.newBalanceRaw, newAllowanceRaw: remaining.toString() };
}

export function applyTokenPauseState(token: RegisteredToken, paused: boolean): TokenLifecycleResult {
  if (token.pausable === false) {
    return { ok: false, error: `${token.symbol} is not pausable` };
  }
  token.paused = paused;
  return { ok: true, paused };
}

/**
 * Constant-product AMM formula (Uniswap V2 style):
 * amountOut = (amountIn * (10000 - feeBps) * reserveOut) / (reserveIn * 10000 + amountIn * (10000 - feeBps))
 */
export function computeAmmAmountOut(
  amountIn: bigint,
  reserveIn: bigint,
  reserveOut: bigint,
  feeBps: number = 30
): bigint {
  if (amountIn <= 0n) return 0n;
  if (reserveIn <= 0n || reserveOut <= 0n) {
    throw new Error('Insufficient pool liquidity');
  }
  const feeFactor = BigInt(Math.max(0, 10000 - feeBps));
  const amountInWithFee = amountIn * feeFactor;
  const numerator = amountInWithFee * reserveOut;
  const denominator = reserveIn * 10000n + amountInWithFee;
  return numerator / denominator;
}

export function computePriceImpactBps(
  amountIn: bigint,
  reserveIn: bigint,
  feeBps: number = 30
): number {
  if (amountIn <= 0n || reserveIn <= 0n) return 0;
  // Scaled to basis points (10000 = 100%)
  const tradeShareBps = Number((amountIn * 10000n) / (reserveIn + amountIn));
  return Math.min(10000, tradeShareBps + feeBps);
}

/**
 * Compute deterministic bank-backed NAV per JOC3 token.
 */
export function computeBankBackedValuation(params: {
  totalBankReservesUsd: number;
  joc3TotalSupplyFormatted: number;
  ethUsdPrice?: number;
}): {
  totalBankReservesUsd: number;
  joc3PriceUsd: number;
  joc3PriceEth: number;
  ethUsdPrice: number;
  joc3Supply: number;
  impliedMarketCapUsd: number;
  collateralRatioPct: number;
} {
  const reserves = Math.max(0, Number(params.totalBankReservesUsd) || 0);
  const supply = Math.max(1, Number(params.joc3TotalSupplyFormatted) || 1);
  const ethUsdPrice = Math.max(1, Number(params.ethUsdPrice) || DEFAULT_ETH_USD_PRICE);
  const joc3PriceUsd = reserves / supply;
  const joc3PriceEth = joc3PriceUsd / ethUsdPrice;
  const impliedMarketCapUsd = joc3PriceUsd * supply;
  const collateralRatioPct = impliedMarketCapUsd > 0 ? (reserves / impliedMarketCapUsd) * 100 : 100;

  return {
    totalBankReservesUsd: Number(reserves.toFixed(2)),
    joc3PriceUsd: Number(joc3PriceUsd.toFixed(6)),
    joc3PriceEth: Number(joc3PriceEth.toFixed(10)),
    ethUsdPrice: Number(ethUsdPrice.toFixed(2)),
    joc3Supply: supply,
    impliedMarketCapUsd: Number(impliedMarketCapUsd.toFixed(2)),
    collateralRatioPct: Number(collateralRatioPct.toFixed(2)),
  };
}

export function deriveDeterministicContractAddress(symbol: string, nonce: number): string {
  const digest = keccak256(toUtf8Bytes(`KRONOS_ERC20_${symbol.toUpperCase()}_${nonce}_${SOVEREIGN_CHAIN_ID}`));
  return getAddress('0x' + digest.slice(26));
}

export function computeReserveProofHash(payload: {
  chainId: number;
  blockNumber: number;
  totalBankReservesUsd: number;
  joc3PriceUsd: number;
  joc3Supply: number;
  timestamp: string;
}): string {
  const canonical = JSON.stringify({
    chainId: payload.chainId,
    blockNumber: payload.blockNumber,
    totalBankReservesUsd: payload.totalBankReservesUsd.toFixed(2),
    joc3PriceUsd: payload.joc3PriceUsd.toFixed(6),
    joc3Supply: payload.joc3Supply,
    timestamp: payload.timestamp,
  });
  return keccak256(toUtf8Bytes(canonical));
}

export function decodeAndResolveEthCall(params: {
  to: string;
  data: string;
  tokens: Record<string, RegisteredToken>;
  pools: LiquidityPool[];
  joc3PriceUsd: number;
  blockTimestamp: number;
  blockNumber: number;
}): { ok: true; result: string } | { ok: false; message: string } {
  const cleanTo = params.to.toLowerCase();
  const data = (params.data || '0x').trim();
  if (!data.startsWith('0x') || data.length < 10) {
    return { ok: true, result: '0x' };
  }
  const selector = data.slice(0, 10).toLowerCase();

  // 1. Check Oracle contract (Chainlink-compatible AggregatorV3Interface)
  if (cleanTo === ORACLE_CONTRACT_ADDRESS.toLowerCase()) {
    const answer = BigInt(Math.round(params.joc3PriceUsd * 1e8)); // 8 decimals Chainlink convention
    if (selector === ORACLE_IFACE.getFunction('latestAnswer')?.selector) {
      return { ok: true, result: ORACLE_IFACE.encodeFunctionResult('latestAnswer', [answer]) };
    }
    if (selector === ORACLE_IFACE.getFunction('decimals')?.selector) {
      return { ok: true, result: ORACLE_IFACE.encodeFunctionResult('decimals', [8]) };
    }
    if (selector === ORACLE_IFACE.getFunction('latestRoundData')?.selector) {
      return {
        ok: true,
        result: ORACLE_IFACE.encodeFunctionResult('latestRoundData', [
          BigInt(params.blockNumber),
          answer,
          BigInt(params.blockTimestamp),
          BigInt(params.blockTimestamp),
          BigInt(params.blockNumber),
        ]),
      };
    }
  }

  // 2. Check Uniswap V2 Pair contracts
  const pool = params.pools.find((p) => p.pairAddress.toLowerCase() === cleanTo);
  if (pool) {
    if (selector === PAIR_IFACE.getFunction('getReserves')?.selector) {
      return {
        ok: true,
        result: PAIR_IFACE.encodeFunctionResult('getReserves', [
          BigInt(pool.reserve0Raw),
          BigInt(pool.reserve1Raw),
          params.blockTimestamp % 2 ** 32,
        ]),
      };
    }
    if (selector === PAIR_IFACE.getFunction('token0')?.selector) {
      return { ok: true, result: PAIR_IFACE.encodeFunctionResult('token0', [pool.token0]) };
    }
    if (selector === PAIR_IFACE.getFunction('token1')?.selector) {
      return { ok: true, result: PAIR_IFACE.encodeFunctionResult('token1', [pool.token1]) };
    }
  }

  // 3. Check Uniswap V2 Router contract
  if (cleanTo === ROUTER_CONTRACT_ADDRESS.toLowerCase()) {
    if (selector === ROUTER_IFACE.getFunction('getAmountOut')?.selector) {
      try {
        const [amountIn, reserveIn, reserveOut] = ROUTER_IFACE.decodeFunctionData('getAmountOut', data);
        const out = computeAmmAmountOut(BigInt(amountIn), BigInt(reserveIn), BigInt(reserveOut), 30);
        return { ok: true, result: ROUTER_IFACE.encodeFunctionResult('getAmountOut', [out]) };
      } catch (e: any) {
        return { ok: false, message: e?.message || 'getAmountOut revert' };
      }
    }
    if (selector === ROUTER_IFACE.getFunction('getAmountsOut')?.selector) {
      try {
        const [amountIn, pathArr] = ROUTER_IFACE.decodeFunctionData('getAmountsOut', data);
        const pathAddresses = Array.from(pathArr as string[]).map((a) => a.toLowerCase());
        if (pathAddresses.length < 2) {
          return { ok: false, message: 'UniswapV2Library: INVALID_PATH' };
        }
        const amounts: bigint[] = [BigInt(amountIn)];
        for (let i = 0; i < pathAddresses.length - 1; i++) {
          const fromAddr = pathAddresses[i];
          const toAddr = pathAddresses[i + 1];
          const hopPool = params.pools.find(
            (p) =>
              (p.token0.toLowerCase() === fromAddr && p.token1.toLowerCase() === toAddr) ||
              (p.token1.toLowerCase() === fromAddr && p.token0.toLowerCase() === toAddr)
          );
          if (!hopPool) {
            return { ok: false, message: `Pair not found for ${fromAddr} -> ${toAddr}` };
          }
          const isForward = hopPool.token0.toLowerCase() === fromAddr;
          const rIn = BigInt(isForward ? hopPool.reserve0Raw : hopPool.reserve1Raw);
          const rOut = BigInt(isForward ? hopPool.reserve1Raw : hopPool.reserve0Raw);
          amounts.push(computeAmmAmountOut(amounts[i], rIn, rOut, hopPool.feeBps));
        }
        return { ok: true, result: ROUTER_IFACE.encodeFunctionResult('getAmountsOut', [amounts]) };
      } catch (e: any) {
        return { ok: false, message: e?.message || 'getAmountsOut revert' };
      }
    }
  }

  // 4. Check registered ERC-20 tokens
  const token = params.tokens[cleanTo];
  if (token) {
    try {
      if (selector === ERC20_IFACE.getFunction('name')?.selector) {
        return { ok: true, result: ERC20_IFACE.encodeFunctionResult('name', [token.name]) };
      }
      if (selector === ERC20_IFACE.getFunction('symbol')?.selector) {
        return { ok: true, result: ERC20_IFACE.encodeFunctionResult('symbol', [token.symbol]) };
      }
      if (selector === ERC20_IFACE.getFunction('decimals')?.selector) {
        return { ok: true, result: ERC20_IFACE.encodeFunctionResult('decimals', [token.decimals]) };
      }
      if (selector === ERC20_IFACE.getFunction('totalSupply')?.selector) {
        return { ok: true, result: ERC20_IFACE.encodeFunctionResult('totalSupply', [BigInt(token.totalSupplyRaw)]) };
      }
      if (selector === ERC20_IFACE.getFunction('balanceOf')?.selector) {
        const [owner] = ERC20_IFACE.decodeFunctionData('balanceOf', data);
        const bal = BigInt(token.balances[String(owner).toLowerCase()] || '0');
        return { ok: true, result: ERC20_IFACE.encodeFunctionResult('balanceOf', [bal]) };
      }
      if (selector === ERC20_IFACE.getFunction('allowance')?.selector) {
        const [ownerAddr, spenderAddr] = ERC20_IFACE.decodeFunctionData('allowance', data);
        const allowed = getTokenAllowance(token, String(ownerAddr), String(spenderAddr));
        return { ok: true, result: ERC20_IFACE.encodeFunctionResult('allowance', [allowed]) };
      }
      if (selector === ERC20_IFACE.getFunction('owner')?.selector) {
        const ownerAddr = normalizeHexAddress(token.owner || token.creator) || TREASURY_VAULT_ADDRESS;
        return { ok: true, result: ERC20_IFACE.encodeFunctionResult('owner', [ownerAddr]) };
      }
      if (selector === ERC20_IFACE.getFunction('paused')?.selector) {
        return { ok: true, result: ERC20_IFACE.encodeFunctionResult('paused', [Boolean(token.paused)]) };
      }
      if (selector === ERC20_IFACE.getFunction('cap')?.selector) {
        const capVal = token.maxSupplyRaw ? BigInt(token.maxSupplyRaw) : 0n;
        return { ok: true, result: ERC20_IFACE.encodeFunctionResult('cap', [capVal]) };
      }
    } catch (e: any) {
      return { ok: false, message: e?.message || 'ERC-20 call reverted' };
    }
  }

  return { ok: true, result: '0x' };
}

export function buildUniswapTokenList(params: {
  tokens: RegisteredToken[];
  originUrl: string;
}) {
  return {
    name: 'Kronos Apex / SovereignGlobalWealthChain Token List',
    timestamp: new Date().toISOString(),
    version: { major: 1, minor: 0, patch: 0 },
    keywords: ['sovereign', 'kronos', 'joc3', 'bank-backed', 'uniswap'],
    tags: {
      bankBacked: {
        name: 'Bank Backed',
        description: 'Tokens valued against connected ledger and bank reserves.',
      },
      sovereign: {
        name: 'Sovereign Native',
        description: 'Issued on SovereignGlobalWealthChain / Kronos Apex.',
      },
    },
    tokens: params.tokens.map((t) => ({
      chainId: SOVEREIGN_CHAIN_ID,
      address: getAddress(t.address),
      name: t.name,
      symbol: t.symbol,
      decimals: t.decimals,
      logoURI: t.logoURI || `${params.originUrl.replace(/\/$/, '')}/favicon.ico`,
      tags: t.backedByLedger ? ['bankBacked', 'sovereign'] : ['sovereign'],
    })),
  };
}

export function escapeHtmlBasic(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const BRIDGE_LOCK_TOPIC = keccak256(
  toUtf8Bytes('BridgeLock(uint256,uint256,address,address,uint256,bytes32)')
);
export const BRIDGE_RELAY_TOPIC = keccak256(
  toUtf8Bytes('BridgeRelayAnchored(bytes32,uint256,uint256,uint256,address,uint256)')
);
export const TESTNET_PROXY_TOPIC = keccak256(
  toUtf8Bytes('TestnetProxyCall(uint256,string,bytes32,uint256)')
);

export type BridgeNetworkSlug = 'joc3' | 'sepolia' | 'base-sepolia' | 'mainnet' | 'base';

export interface NetworkTargetConfig {
  slug: BridgeNetworkSlug;
  chainId: number;
  chainIdHex: string;
  name: string;
  kind: 'sovereign' | 'testnet' | 'mainnet';
  nativeSymbol: string;
  defaultRpcUrls: string[];
  explorerUrl: string;
}

export const ALLOWED_NETWORK_TARGETS: Record<BridgeNetworkSlug, NetworkTargetConfig> = {
  joc3: {
    slug: 'joc3',
    chainId: SOVEREIGN_CHAIN_ID,
    chainIdHex: SOVEREIGN_CHAIN_ID_HEX,
    name: SOVEREIGN_CHAIN_NAME,
    kind: 'sovereign',
    nativeSymbol: SOVEREIGN_NATIVE_SYMBOL,
    defaultRpcUrls: [],
    explorerUrl: '/explorer',
  },
  sepolia: {
    slug: 'sepolia',
    chainId: 11155111,
    chainIdHex: '0xaa36a7',
    name: 'Ethereum Sepolia Testnet',
    kind: 'testnet',
    nativeSymbol: 'SepoliaETH',
    defaultRpcUrls: [
      'https://ethereum-sepolia-rpc.publicnode.com',
      'https://rpc.sepolia.org',
      'https://1rpc.io/sepolia',
    ],
    explorerUrl: 'https://sepolia.etherscan.io',
  },
  'base-sepolia': {
    slug: 'base-sepolia',
    chainId: 84532,
    chainIdHex: '0x14a34',
    name: 'Base Sepolia Testnet',
    kind: 'testnet',
    nativeSymbol: 'ETH',
    defaultRpcUrls: ['https://sepolia.base.org', 'https://base-sepolia-rpc.publicnode.com'],
    explorerUrl: 'https://sepolia.basescan.org',
  },
  mainnet: {
    slug: 'mainnet',
    chainId: 1,
    chainIdHex: '0x1',
    name: 'Ethereum Mainnet',
    kind: 'mainnet',
    nativeSymbol: 'ETH',
    defaultRpcUrls: [
      'https://ethereum-rpc.publicnode.com',
      'https://cloudflare-eth.com',
      'https://1rpc.io/eth',
    ],
    explorerUrl: 'https://etherscan.io',
  },
  base: {
    slug: 'base',
    chainId: 8453,
    chainIdHex: '0x2105',
    name: 'Base Mainnet',
    kind: 'mainnet',
    nativeSymbol: 'ETH',
    defaultRpcUrls: ['https://mainnet.base.org', 'https://base-rpc.publicnode.com'],
    explorerUrl: 'https://basescan.org',
  },
};

export const ALLOWED_PROXY_RPC_METHODS = new Set<string>([
  'eth_chainId',
  'net_version',
  'web3_clientVersion',
  'eth_syncing',
  'eth_blockNumber',
  'eth_gasPrice',
  'eth_maxPriorityFeePerGas',
  'eth_feeHistory',
  'eth_getBalance',
  'eth_getTransactionCount',
  'eth_getCode',
  'eth_getStorageAt',
  'eth_call',
  'eth_estimateGas',
  'eth_getBlockByNumber',
  'eth_getBlockByHash',
  'eth_getTransactionByHash',
  'eth_getTransactionReceipt',
  'eth_getLogs',
  'eth_sendRawTransaction',
]);

export function resolveNetworkTarget(slugOrChainId: string | number): NetworkTargetConfig | null {
  const key = String(slugOrChainId || '').trim().toLowerCase();
  if (key in ALLOWED_NETWORK_TARGETS) {
    return ALLOWED_NETWORK_TARGETS[key as BridgeNetworkSlug];
  }
  const numeric = Number(key);
  if (Number.isFinite(numeric)) {
    return Object.values(ALLOWED_NETWORK_TARGETS).find((n) => n.chainId === numeric) || null;
  }
  if (/^0x[0-9a-f]+$/i.test(key)) {
    const parsedHex = parseInt(key, 16);
    return Object.values(ALLOWED_NETWORK_TARGETS).find((n) => n.chainId === parsedHex) || null;
  }
  return null;
}

export function isAllowedProxyMethod(method: unknown): boolean {
  if (typeof method !== 'string') return false;
  return ALLOWED_PROXY_RPC_METHODS.has(method.trim());
}

export function isAllowedUpstreamHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    // Block localhost, IP literals, and private network ranges (SSRF protection)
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

export interface BridgeQuoteResult {
  sourceNetwork: BridgeNetworkSlug;
  viaNetwork: BridgeNetworkSlug;
  destinationNetwork: BridgeNetworkSlug;
  symbol: string;
  amountIn: number;
  feeBps: number;
  feeAmount: number;
  amountOut: number;
  estimatedRelaySeconds: number;
  settlementMode: 'local-attested-relay' | 'live-broadcast';
  disclaimer: string;
  merkleLeafHash: string;
}

export function computeBridgeQuote(params: {
  sourceNetwork: BridgeNetworkSlug;
  destinationNetwork: BridgeNetworkSlug;
  symbol: string;
  amountIn: number;
  decimals?: number;
  feeBps?: number;
  recipient?: string;
  blockNumber?: number;
  nonce?: number;
}): BridgeQuoteResult {
  const cleanAmount = Math.max(0, Number(params.amountIn) || 0);
  const feeBps = Math.min(500, Math.max(0, Number.isFinite(params.feeBps) ? Number(params.feeBps) : 15));
  const feeAmount = Number(((cleanAmount * feeBps) / 10000).toFixed(6));
  const amountOut = Number(Math.max(0, cleanAmount - feeAmount).toFixed(6));
  const recipient = (params.recipient || TREASURY_VAULT_ADDRESS).toLowerCase();
  const merkleLeafHash = keccak256(
    toUtf8Bytes(
      JSON.stringify({
        src: params.sourceNetwork,
        via: 'joc3',
        dst: params.destinationNetwork,
        symbol: params.symbol.toUpperCase(),
        amountIn: cleanAmount.toFixed(6),
        amountOut: amountOut.toFixed(6),
        recipient,
        blockNumber: params.blockNumber ?? 1,
        nonce: params.nonce ?? 0,
      })
    )
  );
  const involvesTestnetToMainnet =
    (params.sourceNetwork === 'sepolia' || params.sourceNetwork === 'base-sepolia') &&
    (params.destinationNetwork === 'mainnet' || params.destinationNetwork === 'base');

  return {
    sourceNetwork: params.sourceNetwork,
    viaNetwork: 'joc3',
    destinationNetwork: params.destinationNetwork,
    symbol: params.symbol.toUpperCase(),
    amountIn: cleanAmount,
    feeBps,
    feeAmount,
    amountOut,
    estimatedRelaySeconds: involvesTestnetToMainnet ? 18 : 6,
    settlementMode: 'local-attested-relay',
    disclaimer: involvesTestnetToMainnet
      ? 'Attested relay proof anchored on JOC3 (7773001). Testnet assets carry no real economic value on Ethereum/Base Mainnet unless backed by a funded mainnet vault & operator signer.'
      : 'Attested relay proof recorded on SovereignGlobalWealthChain (7773001). Configure server signer keys for real cross-chain broadcast.',
    merkleLeafHash,
  };
}

