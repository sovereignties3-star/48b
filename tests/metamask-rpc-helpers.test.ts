import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { toUtf8String } from 'ethers';
import {
  buildMetaMaskActionMessage,
  encodePersonalSignMessage,
  isAiStudioPreviewHost,
  isLikelyHtmlPayload,
  isValidRpcUrl,
} from '../src/utils/metamaskRpcHelpers';

describe('metamaskRpcHelpers', () => {
  it('detects nginx 302 HTML and <!DOCTYPE html> payloads', () => {
    assert.equal(isLikelyHtmlPayload('<html>\r\n<head><title>302 Found</title></head></html>'), true);
    assert.equal(isLikelyHtmlPayload('<!DOCTYPE html><html></html>'), true);
    assert.equal(isLikelyHtmlPayload('{"jsonrpc":"2.0","result":"0x769b49"}', 'text/html'), true);
    assert.equal(isLikelyHtmlPayload('{"jsonrpc":"2.0","id":1,"result":"0x769b49"}', 'application/json'), false);
  });

  it('validates http/https RPC URLs and rejects unsafe schemes', () => {
    assert.equal(isValidRpcUrl('http://localhost:3000/rpc'), true);
    assert.equal(isValidRpcUrl('https://example.com/api/rpc/jsonrpc'), true);
    assert.equal(isValidRpcUrl('javascript:alert(1)'), false);
    assert.equal(isValidRpcUrl('not-a-url'), false);
    assert.equal(isValidRpcUrl(''), false);
  });

  it('detects AI Studio preview hosts accurately', () => {
    assert.equal(isAiStudioPreviewHost('ais-dev-abc123.us-west1.run.app'), true);
    assert.equal(isAiStudioPreviewHost('ais-pre-abc123.us-west1.run.app'), true);
    assert.equal(isAiStudioPreviewHost('localhost'), false);
    assert.equal(isAiStudioPreviewHost('aibanking.dev'), false);
  });

  it('builds and hex-encodes readable MetaMask personal_sign confirmation messages', () => {
    const msg = buildMetaMaskActionMessage({
      action: 'MINT_ERC20_TOKENS',
      chainId: 7773001,
      chainIdHex: '0x769b49',
      account: '0x71C8360E34bb6F0f01344428b715C8271eD8b4e7',
      details: { Token: 'KGLD', Amount: '5000', EmptyIgnored: '' },
    });
    assert.ok(msg.includes('MINT_ERC20_TOKENS'));
    assert.ok(msg.includes('7773001 (0x769b49)'));
    assert.ok(msg.includes('Amount: 5000'));
    assert.ok(!msg.includes('EmptyIgnored'));

    const hex = encodePersonalSignMessage(msg);
    assert.ok(hex.startsWith('0x'));
    assert.equal(toUtf8String(hex), msg);
  });
});
