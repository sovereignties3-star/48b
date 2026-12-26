import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  Eip6963ProviderDetail,
  EthereumProviderLike,
  extractEthereumErrorCode,
  formatMetaMaskError,
  parseChainId,
  resolveBrowserMetaMaskProvider,
} from '../src/utils/ethereumProvider';

function makeProvider(flags: Partial<EthereumProviderLike> = {}): EthereumProviderLike {
  return {
    request: async () => [],
    ...flags,
  };
}

describe('ethereumProvider helpers', () => {
  it('parses hex, decimal, and numeric chain IDs', () => {
    assert.equal(parseChainId('0x1'), 1);
    assert.equal(parseChainId('0xaa36a7'), 11155111);
    assert.equal(parseChainId('137'), 137);
    assert.equal(parseChainId(17000), 17000);
    assert.equal(parseChainId(''), null);
    assert.equal(parseChainId('0x0'), null);
  });

  it('extracts EIP-1193 error codes from flat and nested ethers errors', () => {
    assert.equal(extractEthereumErrorCode({ code: 4001 }), 4001);
    assert.equal(extractEthereumErrorCode({ error: { code: -32002 } }), -32002);
    assert.equal(extractEthereumErrorCode({ info: { error: { code: 4902 } } }), 4902);
    assert.equal(extractEthereumErrorCode(new Error('nope')), null);
  });

  it('prefers EIP-6963 MetaMask over competing injected wallets', () => {
    const coinbase = makeProvider({ isCoinbaseWallet: true });
    const metamask = makeProvider({ isMetaMask: true });
    const announced: Eip6963ProviderDetail[] = [
      { info: { uuid: '1', name: 'Coinbase Wallet', icon: '', rdns: 'com.coinbase.wallet' }, provider: coinbase },
      { info: { uuid: '2', name: 'MetaMask', icon: '', rdns: 'io.metamask' }, provider: metamask },
    ];
    assert.equal(resolveBrowserMetaMaskProvider(announced, coinbase), metamask);
  });

  it('prefers pure MetaMask inside window.ethereum.providers', () => {
    const rabby = makeProvider({ isMetaMask: true, isRabby: true });
    const metamask = makeProvider({ isMetaMask: true });
    const injected = makeProvider({ providers: [rabby, metamask] });
    assert.equal(resolveBrowserMetaMaskProvider([], injected), metamask);
  });

  it('returns null when no provider exists', () => {
    assert.equal(resolveBrowserMetaMaskProvider([], null), null);
  });

  it('formats 4001 rejection errors clearly', () => {
    const msg = formatMetaMaskError({ code: 4001, message: 'User rejected' });
    assert.match(msg, /rejected/i);
  });

  it('formats -32002 pending request errors clearly', () => {
    const msg = formatMetaMaskError({ code: -32002 });
    assert.match(msg, /pending/i);
  });

  it('explains iframe restriction when MetaMask is missing inside preview frame', () => {
    const msg = formatMetaMaskError(new Error('MetaMask not detected'), { inIframe: true });
    assert.match(msg, /iframe/i);
    assert.match(msg, /Sandbox Wallet/i);
  });
});
