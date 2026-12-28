import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ERC20_IFACE,
  JOC3_CONTRACT_ADDRESS,
  JOC3_SUSD_PAIR_ADDRESS,
  ORACLE_CONTRACT_ADDRESS,
  ORACLE_IFACE,
  PAIR_IFACE,
  ROUTER_CONTRACT_ADDRESS,
  ROUTER_IFACE,
  SOVEREIGN_CHAIN_ID,
  SUSD_CONTRACT_ADDRESS,
  TREASURY_VAULT_ADDRESS,
  applyTokenApprove,
  applyTokenBurn,
  applyTokenMint,
  applyTokenPauseState,
  applyTokenTransfer,
  applyTokenTransferFrom,
  buildUniswapTokenList,
  computeAmmAmountOut,
  computeBankBackedValuation,
  computeBridgeQuote,
  computeReserveProofHash,
  decodeAndResolveEthCall,
  deriveDeterministicContractAddress,
  escapeHtmlBasic,
  formatTokenUnits,
  isAllowedProxyMethod,
  isAllowedUpstreamHttpsUrl,
  isSafeLogoUri,
  parseTokenUnits,
  resolveNetworkTarget,
  type LiquidityPool,
  type RegisteredToken,
} from '../src/utils/sovereignChainEngine';

const sampleTokens: Record<string, RegisteredToken> = {
  [JOC3_CONTRACT_ADDRESS.toLowerCase()]: {
    address: JOC3_CONTRACT_ADDRESS,
    name: 'Sovereign Global Wealth Token',
    symbol: 'JOC3',
    decimals: 18,
    totalSupplyRaw: parseTokenUnits('10000000', 18).toString(),
    totalSupplyFormatted: '10000000',
    balances: {
      [TREASURY_VAULT_ADDRESS.toLowerCase()]: parseTokenUnits('8500000', 18).toString(),
    },
    creator: TREASURY_VAULT_ADDRESS,
    createdAt: '2026-12-21T00:00:00.000Z',
    backedByLedger: true,
  },
  [SUSD_CONTRACT_ADDRESS.toLowerCase()]: {
    address: SUSD_CONTRACT_ADDRESS,
    name: 'Kronos Sovereign USD',
    symbol: 'sUSD',
    decimals: 18,
    totalSupplyRaw: parseTokenUnits('50000000', 18).toString(),
    totalSupplyFormatted: '50000000',
    balances: {},
    creator: TREASURY_VAULT_ADDRESS,
    createdAt: '2026-12-21T00:00:00.000Z',
    backedByLedger: true,
  },
};

const samplePools: LiquidityPool[] = [
  {
    id: 'JOC3-sUSD',
    pairAddress: JOC3_SUSD_PAIR_ADDRESS,
    token0: JOC3_CONTRACT_ADDRESS,
    token1: SUSD_CONTRACT_ADDRESS,
    reserve0Raw: parseTokenUnits('1000000', 18).toString(),
    reserve1Raw: parseTokenUnits('56800000', 18).toString(),
    feeBps: 30,
    updatedAt: '2026-12-21T00:00:00.000Z',
  },
];

describe('sovereignChainEngine', () => {
  it('parses and formats 18-decimal token units accurately', () => {
    const raw = parseTokenUnits('1234.56', 18);
    assert.equal(formatTokenUnits(raw, 18), '1234.56');
    assert.equal(formatTokenUnits(parseTokenUnits('0.0005', 18), 18), '0.0005');
  });

  it('computes Uniswap V2 constant-product amountOut with 0.30% fee', () => {
    const out = computeAmmAmountOut(
      parseTokenUnits('1000', 18),
      parseTokenUnits('1000000', 18),
      parseTokenUnits('56800000', 18),
      30
    );
    const outFloat = Number(formatTokenUnits(out, 18, 2));
    assert.ok(outFloat > 56500 && outFloat < 56800, `Expected ~56573, got ${outFloat}`);
  });

  it('computes bank-backed JOC3 NAV in USD and ETH', () => {
    const val = computeBankBackedValuation({
      totalBankReservesUsd: 568000000,
      joc3TotalSupplyFormatted: 10000000,
      ethUsdPrice: 3250,
    });
    assert.equal(val.joc3PriceUsd, 56.8);
    assert.equal(val.collateralRatioPct, 100);
    assert.ok(val.joc3PriceEth > 0.017 && val.joc3PriceEth < 0.018);
  });

  it('decodes and encodes ERC-20 eth_call queries for JOC3', () => {
    const nameCall = decodeAndResolveEthCall({
      to: JOC3_CONTRACT_ADDRESS,
      data: ERC20_IFACE.encodeFunctionData('name', []),
      tokens: sampleTokens,
      pools: samplePools,
      joc3PriceUsd: 56.8,
      blockTimestamp: 1700000000,
      blockNumber: 100,
    });
    assert.equal(nameCall.ok, true);
    if (nameCall.ok) {
      const [name] = ERC20_IFACE.decodeFunctionResult('name', nameCall.result);
      assert.equal(name, 'Sovereign Global Wealth Token');
    }

    const balCall = decodeAndResolveEthCall({
      to: JOC3_CONTRACT_ADDRESS,
      data: ERC20_IFACE.encodeFunctionData('balanceOf', [TREASURY_VAULT_ADDRESS]),
      tokens: sampleTokens,
      pools: samplePools,
      joc3PriceUsd: 56.8,
      blockTimestamp: 1700000000,
      blockNumber: 100,
    });
    assert.equal(balCall.ok, true);
    if (balCall.ok) {
      const [bal] = ERC20_IFACE.decodeFunctionResult('balanceOf', balCall.result);
      assert.equal(formatTokenUnits(bal, 18), '8500000');
    }
  });

  it('resolves Uniswap pair getReserves, router getAmountsOut, and oracle latestAnswer', () => {
    const reservesCall = decodeAndResolveEthCall({
      to: JOC3_SUSD_PAIR_ADDRESS,
      data: PAIR_IFACE.encodeFunctionData('getReserves', []),
      tokens: sampleTokens,
      pools: samplePools,
      joc3PriceUsd: 56.8,
      blockTimestamp: 1700000000,
      blockNumber: 100,
    });
    assert.equal(reservesCall.ok, true);
    if (reservesCall.ok) {
      const [r0, r1] = PAIR_IFACE.decodeFunctionResult('getReserves', reservesCall.result);
      assert.equal(formatTokenUnits(r0, 18), '1000000');
      assert.equal(formatTokenUnits(r1, 18), '56800000');
    }

    const quoteCall = decodeAndResolveEthCall({
      to: ROUTER_CONTRACT_ADDRESS,
      data: ROUTER_IFACE.encodeFunctionData('getAmountsOut', [
        parseTokenUnits('10', 18),
        [JOC3_CONTRACT_ADDRESS, SUSD_CONTRACT_ADDRESS],
      ]),
      tokens: sampleTokens,
      pools: samplePools,
      joc3PriceUsd: 56.8,
      blockTimestamp: 1700000000,
      blockNumber: 100,
    });
    assert.equal(quoteCall.ok, true);
    if (quoteCall.ok) {
      const [amounts] = ROUTER_IFACE.decodeFunctionResult('getAmountsOut', quoteCall.result);
      assert.equal(amounts.length, 2);
      assert.ok(BigInt(amounts[1]) > parseTokenUnits('560', 18));
    }

    const oracleCall = decodeAndResolveEthCall({
      to: ORACLE_CONTRACT_ADDRESS,
      data: ORACLE_IFACE.encodeFunctionData('latestAnswer', []),
      tokens: sampleTokens,
      pools: samplePools,
      joc3PriceUsd: 56.8,
      blockTimestamp: 1700000000,
      blockNumber: 100,
    });
    assert.equal(oracleCall.ok, true);
    if (oracleCall.ok) {
      const [answer] = ORACLE_IFACE.decodeFunctionResult('latestAnswer', oracleCall.result);
      assert.equal(BigInt(answer), 5680000000n);
    }
  });

  it('produces valid Uniswap token list JSON and deterministic reserve proofs', () => {
    const list = buildUniswapTokenList({
      tokens: Object.values(sampleTokens),
      originUrl: 'https://aibanking.dev',
    });
    assert.equal(list.tokens.length, 2);
    assert.equal(list.tokens[0].chainId, SOVEREIGN_CHAIN_ID);
    assert.equal(list.tokens[0].symbol, 'JOC3');

    const proof1 = computeReserveProofHash({
      chainId: SOVEREIGN_CHAIN_ID,
      blockNumber: 101,
      totalBankReservesUsd: 568000000,
      joc3PriceUsd: 56.8,
      joc3Supply: 10000000,
      timestamp: '2026-12-21T00:00:00.000Z',
    });
    const proof2 = computeReserveProofHash({
      chainId: SOVEREIGN_CHAIN_ID,
      blockNumber: 101,
      totalBankReservesUsd: 568000000,
      joc3PriceUsd: 56.8,
      joc3Supply: 10000000,
      timestamp: '2026-12-21T00:00:00.000Z',
    });
    assert.equal(proof1, proof2);
    assert.match(proof1, /^0x[0-9a-f]{64}$/);
  });

  it('derives deterministic valid EVM addresses and escapes HTML', () => {
    const addr1 = deriveDeterministicContractAddress('KRON', 1);
    const addr2 = deriveDeterministicContractAddress('KRON', 1);
    assert.equal(addr1, addr2);
    assert.match(addr1, /^0x[0-9a-fA-F]{40}$/);
    assert.equal(escapeHtmlBasic('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
  });

  it('enforces full custom ERC-20 lifecycle: mint with cap, burn, transfer, pause, approve, transferFrom', () => {
    const owner = '0x1111111111111111111111111111111111111111';
    const spender = '0x2222222222222222222222222222222222222222';
    const recipient = '0x3333333333333333333333333333333333333333';
    const addr = deriveDeterministicContractAddress('MYT', 42);

    const token: RegisteredToken = {
      address: addr,
      name: 'My Custom Token',
      symbol: 'MYT',
      decimals: 18,
      totalSupplyRaw: parseTokenUnits('1000', 18).toString(),
      totalSupplyFormatted: '1000',
      maxSupplyRaw: parseTokenUnits('1500', 18).toString(),
      balances: { [owner.toLowerCase()]: parseTokenUnits('1000', 18).toString() },
      allowances: {},
      owner,
      mintable: true,
      burnable: true,
      pausable: true,
      paused: false,
      creator: owner,
      createdAt: '2026-12-21T00:00:00.000Z',
      backedByLedger: false,
    };

    const mintOk = applyTokenMint(token, owner, parseTokenUnits('400', 18));
    assert.equal(mintOk.ok, true);
    assert.equal(token.totalSupplyFormatted, '1400');

    const mintFail = applyTokenMint(token, owner, parseTokenUnits('200', 18));
    assert.equal(mintFail.ok, false);

    token.mintable = false;
    assert.equal(applyTokenMint(token, owner, parseTokenUnits('10', 18)).ok, false);
    token.mintable = true;

    const burnOk = applyTokenBurn(token, owner, parseTokenUnits('200', 18));
    assert.equal(burnOk.ok, true);
    assert.equal(token.totalSupplyFormatted, '1200');

    assert.equal(applyTokenBurn(token, owner, parseTokenUnits('5000', 18)).ok, false);

    token.burnable = false;
    assert.equal(applyTokenBurn(token, owner, parseTokenUnits('10', 18)).ok, false);
    token.burnable = true;

    assert.equal(applyTokenPauseState(token, true).ok, true);
    assert.equal(applyTokenTransfer(token, owner, recipient, parseTokenUnits('50', 18)).ok, false);
    assert.equal(applyTokenPauseState(token, false).ok, true);

    assert.equal(applyTokenTransfer(token, owner, recipient, parseTokenUnits('100', 18)).ok, true);
    assert.equal(formatTokenUnits(token.balances[recipient.toLowerCase()], 18), '100');

    assert.equal(applyTokenApprove(token, owner, spender, parseTokenUnits('250', 18)).ok, true);
    assert.equal(applyTokenTransferFrom(token, spender, owner, recipient, parseTokenUnits('300', 18)).ok, false);
    assert.equal(applyTokenTransferFrom(token, spender, owner, recipient, parseTokenUnits('150', 18)).ok, true);
    assert.equal(formatTokenUnits(token.balances[recipient.toLowerCase()], 18), '250');

    const registry = { [addr.toLowerCase()]: token };
    const allowCall = decodeAndResolveEthCall({
      to: addr,
      data: ERC20_IFACE.encodeFunctionData('allowance', [owner, spender]),
      tokens: registry,
      pools: [],
      joc3PriceUsd: 1,
      blockTimestamp: 1700000000,
      blockNumber: 1,
    });
    assert.equal(allowCall.ok, true);
    if (allowCall.ok) {
      const [rem] = ERC20_IFACE.decodeFunctionResult('allowance', allowCall.result);
      assert.equal(formatTokenUnits(rem, 18), '100');
    }

    const ownerCall = decodeAndResolveEthCall({
      to: addr,
      data: ERC20_IFACE.encodeFunctionData('owner', []),
      tokens: registry,
      pools: [],
      joc3PriceUsd: 1,
      blockTimestamp: 1700000000,
      blockNumber: 1,
    });
    assert.equal(ownerCall.ok, true);
    if (ownerCall.ok) {
      const [retOwner] = ERC20_IFACE.decodeFunctionResult('owner', ownerCall.result);
      assert.equal(String(retOwner).toLowerCase(), owner.toLowerCase());
    }

    const capCall = decodeAndResolveEthCall({
      to: addr,
      data: ERC20_IFACE.encodeFunctionData('cap', []),
      tokens: registry,
      pools: [],
      joc3PriceUsd: 1,
      blockTimestamp: 1700000000,
      blockNumber: 1,
    });
    assert.equal(capCall.ok, true);
    if (capCall.ok) {
      const [capVal] = ERC20_IFACE.decodeFunctionResult('cap', capCall.result);
      assert.equal(formatTokenUnits(capVal, 18), '1500');
    }

    const pausedCall = decodeAndResolveEthCall({
      to: addr,
      data: ERC20_IFACE.encodeFunctionData('paused', []),
      tokens: registry,
      pools: [],
      joc3PriceUsd: 1,
      blockTimestamp: 1700000000,
      blockNumber: 1,
    });
    assert.equal(pausedCall.ok, true);
    if (pausedCall.ok) {
      const [isPaused] = ERC20_IFACE.decodeFunctionResult('paused', pausedCall.result);
      assert.equal(isPaused, false);
    }
  });

  it('validates safe logoURI schemes', () => {
    assert.equal(isSafeLogoUri(''), true);
    assert.equal(isSafeLogoUri('/assets/logo.png'), true);
    assert.equal(isSafeLogoUri('https://aibanking.dev/logo.png'), true);
    assert.equal(isSafeLogoUri('javascript:alert(1)'), false);
    assert.equal(isSafeLogoUri('data:image/svg+xml,<svg></svg>'), false);
  assert.equal(isSafeLogoUri('//evil.example/x.png'), false);
  });

  it('validates proxy network resolution, method allowlist, and SSRF upstream guards', () => {
    const sepolia = resolveNetworkTarget('sepolia');
    assert.ok(sepolia && sepolia.chainId === 11155111);
    const byId = resolveNetworkTarget(1);
    assert.ok(byId && byId.slug === 'mainnet');
    const byHex = resolveNetworkTarget('0x14a34');
    assert.ok(byHex && byHex.slug === 'base-sepolia');
    assert.equal(resolveNetworkTarget('evilnet'), null);

    assert.equal(isAllowedProxyMethod('eth_blockNumber'), true);
    assert.equal(isAllowedProxyMethod('eth_sendRawTransaction'), true);
    assert.equal(isAllowedProxyMethod('admin_addPeer'), false);
    assert.equal(isAllowedProxyMethod('debug_traceCall'), false);

    assert.equal(isAllowedUpstreamHttpsUrl('https://ethereum-sepolia-rpc.publicnode.com'), true);
    assert.equal(isAllowedUpstreamHttpsUrl('http://ethereum-sepolia-rpc.publicnode.com'), false);
    assert.equal(isAllowedUpstreamHttpsUrl('https://localhost:8545'), false);
    assert.equal(isAllowedUpstreamHttpsUrl('https://127.0.0.1:8545'), false);
    assert.equal(isAllowedUpstreamHttpsUrl('https://169.254.169.254/latest/meta-data'), false);
  });

  it('computes deterministic bridge relay quotes and Merkle leaf hashes with clear disclaimer', () => {
    const q1 = computeBridgeQuote({
      sourceNetwork: 'sepolia',
      destinationNetwork: 'mainnet',
      symbol: 'JOC3',
      amountIn: 250,
      recipient: TREASURY_VAULT_ADDRESS,
      blockNumber: 39,
      nonce: 1,
    });
    const q2 = computeBridgeQuote({
      sourceNetwork: 'sepolia',
      destinationNetwork: 'mainnet',
      symbol: 'JOC3',
      amountIn: 250,
      recipient: TREASURY_VAULT_ADDRESS,
      blockNumber: 39,
      nonce: 1,
    });
    assert.equal(q1.viaNetwork, 'joc3');
    assert.equal(q1.feeBps, 15);
    assert.equal(q1.feeAmount, 0.375);
    assert.equal(q1.amountOut, 249.625);
    assert.equal(q1.settlementMode, 'local-attested-relay');
    assert.equal(q1.merkleLeafHash, q2.merkleLeafHash);
    assert.match(q1.merkleLeafHash, /^0x[0-9a-f]{64}$/);
    assert.ok(q1.disclaimer.toLowerCase().includes('no real economic value'));
  });
});

