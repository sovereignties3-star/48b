import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCosmosAssetListJson,
  buildCosmosChainJson,
  buildEip155ChainJson,
  buildEip155Filename,
  buildRegistryCliCommands,
  buildWalletAddParamsFromChainList,
  getEvmStackPreset,
  isAllowedPublicHttpsEndpoint,
  isPrivateOrPreviewRpcHost,
  isSafeHttpOrWsUrl,
  isTestnetChainEntry,
  sanitizeChainIdInt,
  validateCosmosBundle,
  validateEip155ChainJson,
} from '../src/utils/chainRegistryBuilder';

test('sanitizeChainIdInt accepts positive safe integers and rejects invalid inputs', () => {
  assert.equal(sanitizeChainIdInt(7773001), 7773001);
  assert.equal(sanitizeChainIdInt('11155111'), 11155111);
  assert.equal(sanitizeChainIdInt(' 1 '), 1);
  assert.equal(sanitizeChainIdInt(0), null);
  assert.equal(sanitizeChainIdInt(-5), null);
  assert.equal(sanitizeChainIdInt('1.5'), null);
  assert.equal(sanitizeChainIdInt('0x769b49'), null);
  assert.equal(sanitizeChainIdInt('../123'), null);
  assert.equal(sanitizeChainIdInt(''), null);
});

test('buildEip155Filename prevents path traversal and formats canonical path', () => {
  assert.equal(buildEip155Filename(7773001), '_data/chains/eip155-7773001.json');
  assert.equal(buildEip155Filename('8453'), '_data/chains/eip155-8453.json');
  assert.throws(() => buildEip155Filename('../../etc/passwd'), /positive integer/);
  assert.throws(() => buildEip155Filename(0), /positive integer/);
  assert.throws(() => buildEip155Filename('abc'), /positive integer/);
});

test('isTestnetChainEntry detects explicit flag, common names, and faucet heuristics', () => {
  assert.equal(isTestnetChainEntry({ name: 'Custom Net', testnet: true }), true);
  assert.equal(isTestnetChainEntry({ name: 'Sepolia', chain: 'ETH' }), true);
  assert.equal(isTestnetChainEntry({ name: 'Polygon Amoy Testnet', chain: 'Polygon' }), true);
  assert.equal(
    isTestnetChainEntry({ name: 'Acme Test Chain', faucets: ['https://faucet.example.com'] }),
    true
  );
  assert.equal(isTestnetChainEntry({ name: 'Ethereum Mainnet', chain: 'ETH', shortName: 'eth' }), false);
  assert.equal(isTestnetChainEntry({ name: 'Base', chain: 'ETH', shortName: 'base' }), false);
});

test('URL & SSRF guards enforce safe public HTTPS endpoints for server-side probing', () => {
  assert.equal(isSafeHttpOrWsUrl('https://rpc.example.com'), true);
  assert.equal(isSafeHttpOrWsUrl('wss://ws.example.com'), true);
  assert.equal(isSafeHttpOrWsUrl('ftp://bad.example.com'), false);
  assert.equal(isSafeHttpOrWsUrl('javascript:alert(1)'), false);

  assert.equal(isPrivateOrPreviewRpcHost('http://localhost:3000/rpc'), true);
  assert.equal(isPrivateOrPreviewRpcHost('https://ais-dev-abc123.us-west1.run.app/rpc'), true);
  assert.equal(isPrivateOrPreviewRpcHost('https://rpc.example.org'), false);

  assert.equal(isAllowedPublicHttpsEndpoint('https://ethereum-sepolia-rpc.publicnode.com'), true);
  assert.equal(isAllowedPublicHttpsEndpoint('http://ethereum-sepolia-rpc.publicnode.com'), false);
  assert.equal(isAllowedPublicHttpsEndpoint('https://localhost:8545'), false);
  assert.equal(isAllowedPublicHttpsEndpoint('https://127.0.0.1/rpc'), false);
  assert.equal(isAllowedPublicHttpsEndpoint('https://169.254.169.254/latest/meta-data'), false);
  assert.equal(isAllowedPublicHttpsEndpoint('https://[::1]/rpc'), false);
  assert.equal(isAllowedPublicHttpsEndpoint('https://internal.service.local/rpc'), false);
  assert.equal(isAllowedPublicHttpsEndpoint('https://db.internal/rpc'), false);
});

test('buildEip155ChainJson and validateEip155ChainJson handle valid metadata, errors, and warnings', () => {
  const validDoc = buildEip155ChainJson({
    chainId: 7773001,
    name: 'SovereignGlobalWealthChain',
    shortName: 'JOC3 Net!',
    chain: 'joc3',
    network: 'mainnet',
    rpc: ['https://rpc.joc3.example.org'],
    faucets: [],
    nativeCurrencyName: 'Sovereign Token',
    nativeCurrencySymbol: 'joc3',
    nativeCurrencyDecimals: 18,
    infoURL: 'https://joc3.example.org',
    explorerName: 'JOC3 Explorer',
    explorerUrl: 'https://explorer.joc3.example.org',
    explorerStandard: 'EIP3091',
    slip44: 60,
  });

  assert.equal(validDoc.chainId, 7773001);
  assert.equal(validDoc.networkId, 7773001);
  assert.equal(validDoc.shortName, 'joc3net');
  assert.equal(validDoc.chain, 'JOC3');
  assert.equal(validDoc.nativeCurrency.symbol, 'JOC3');
  assert.equal(validDoc.slip44, 60);
  const validReport = validateEip155ChainJson(validDoc);
  assert.equal(validReport.valid, true);
  assert.equal(validReport.errors.length, 0);
  assert.equal(validReport.warnings.length, 0);
  assert.equal(validReport.filename, '_data/chains/eip155-7773001.json');

  // Preview/HTTP warnings
  const previewReport = validateEip155ChainJson({
    ...validDoc,
    network: 'testnet',
    rpc: ['https://ais-dev-demo.us-west1.run.app/rpc', 'http://rpc.example.org'],
    faucets: [],
    explorers: [{ name: 'Bad', url: 'https://exp.example.org', standard: 'CUSTOM' }],
  });
  assert.equal(previewReport.valid, true);
  assert.ok(previewReport.warnings.some((w) => w.message.includes('auth-gated preview host')));
  assert.ok(previewReport.warnings.some((w) => w.message.includes('plain HTTP')));
  assert.ok(previewReport.warnings.some((w) => w.field === 'faucets'));
  assert.ok(previewReport.warnings.some((w) => w.field === 'explorers[0].standard'));

  // Hard errors
  const invalidReport = validateEip155ChainJson({
    chainId: 0,
    networkId: -1,
    name: 'A',
    shortName: 'bad space',
    chain: 'X',
    rpc: [],
    faucets: ['ftp://invalid'],
    nativeCurrency: { name: '', symbol: '$$$', decimals: 22 },
    infoURL: 'not-a-url',
  });
  assert.equal(invalidReport.valid, false);
  assert.ok(invalidReport.errors.length >= 7);
});

test('Cosmos chain.json & assetlist.json builder and validator', () => {
  const input = {
    chainName: 'Kronos Hub',
    prettyName: 'Kronos Sovereign Hub',
    chainId: 'kronos-1',
    bech32Prefix: 'kronos',
    networkType: 'testnet' as const,
    baseDenom: 'ukronos',
    displayDenom: 'kronos',
    symbol: 'KRN',
    exponent: 6,
    rpcUrl: 'https://rpc.cosmos.example.org',
    restUrl: 'https://rest.cosmos.example.org',
    website: 'https://cosmos.example.org',
  };

  const chainJson = buildCosmosChainJson(input);
  const assetListJson = buildCosmosAssetListJson(input);
  assert.equal(chainJson.chain_name, 'kronoshub');
  assert.equal(chainJson.$schema, '../../chain.schema.json');
  assert.equal(assetListJson.$schema, '../../assetlist.schema.json');
  assert.equal(assetListJson.assets[0].symbol, 'KRN');

  const ok = validateCosmosBundle(chainJson, assetListJson);
  assert.equal(ok.valid, true);
  assert.equal(ok.filename, 'testnets/kronoshub/chain.json + assetlist.json');

  const bad = validateCosmosBundle({ chain_name: 'BAD_NAME', apis: { rpc: [], rest: [] } }, { assets: [] });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 3);
  assert.ok(bad.warnings.length >= 2);
});

test('buildWalletAddParamsFromChainList filters API-key template RPCs and formats hex chainId', () => {
  const params = buildWalletAddParamsFromChainList({
    name: 'Sepolia',
    chain: 'ETH',
    chainId: 11155111,
    nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
    rpc: [
      'https://sepolia.infura.io/v3/${INFURA_API_KEY}',
      'wss://sepolia.example.org',
      'https://ethereum-sepolia-rpc.publicnode.com',
    ],
    explorers: [{ name: 'Etherscan', url: 'https://sepolia.etherscan.io', standard: 'EIP3091' }],
  });

  assert.equal(params.chainId, '0xaa36a7');
  assert.deepEqual(params.rpcUrls, ['https://ethereum-sepolia-rpc.publicnode.com']);
  assert.deepEqual(params.blockExplorerUrls, ['https://sepolia.etherscan.io']);
});

test('getEvmStackPreset returns distinct configured templates for all supported stacks', () => {
  const op = getEvmStackPreset('op-stack', 'https://joc3.example.org/');
  const orbit = getEvmStackPreset('arbitrum-orbit', 'https://joc3.example.org');
  const avax = getEvmStackPreset('avalanche-l1', 'https://joc3.example.org');
  const cdk = getEvmStackPreset('polygon-cdk', 'https://joc3.example.org');
  const custom = getEvmStackPreset('custom-evm', 'https://joc3.example.org');

  assert.equal(op.shortName, 'kronosop');
  assert.equal(op.rpc[0], 'https://joc3.example.org/rpc');
  assert.equal(orbit.network, 'testnet');
  assert.equal(orbit.faucets?.length, 1);
  assert.equal(avax.shortName, 'kronosavax');
  assert.equal(cdk.shortName, 'kronoscdk');
  assert.equal(custom.shortName, 'joc3');
});

test('buildRegistryCliCommands generates valid gh/git scripts for EVM and Cosmos', () => {
  const evm = buildRegistryCliCommands({ ecosystem: 'evm', chainId: 7773001 });
  assert.ok(evm.includes('ethereum-lists/chains'));
  assert.ok(evm.includes('_data/chains/eip155-7773001.json'));
  assert.ok(evm.includes('gh pr create'));

  const cosmos = buildRegistryCliCommands({
    ecosystem: 'cosmos',
    chainName: 'kronos',
    networkType: 'testnet',
  });
  assert.ok(cosmos.includes('cosmos/chain-registry'));
  assert.ok(cosmos.includes('testnets/kronos'));
  assert.ok(cosmos.includes('assetlist.json'));
});
