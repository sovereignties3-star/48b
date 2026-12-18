#!/usr/bin/env node

/**
 * 🏛️ KRONOS APEX FINANCIAL OPERATING SYSTEM CLI
 * Executable entry point for: npx kronos-apex-financial-os | npx kronos
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const command = args[0] || 'help';
const baseUrl = process.env.KRONOS_URL || 'http://localhost:3000';

console.log(`\x1b[36m
   ██╗  ██╗██████╗  ██████╗ ███╗   ██╗ ██████╗ ███████╗
   ██║ ██╔╝██╔══██╗██╔═══██╗████╗  ██║██╔═══██╗██╔════╝
   █████╔╝ ██████╔╝██║   ██║██╔██╗ ██║██║   ██║███████╗
   ██╔═██╗ ██╔══██╗██║   ██║██║╚██╗██║██║   ██║╚════██║
   ██║  ██╗██║  ██║╚██████╔╝██║ ╚████║╚██████╔╝███████║
   ╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═══╝ ╚═════╝ ╚══════╝
   APEX FINANCIAL OS • KRONOS SDK v1.1 • AUTOPILOT • ZKP • PATENTS
\x1b[0m`);

async function callApi(endpoint, method = 'GET', body = undefined) {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  try {
    return { ok: res.ok, status: res.status, data: JSON.parse(text) };
  } catch {
    return { ok: res.ok, status: res.status, data: text };
  }
}

switch (command) {
  case 'serve':
  case 'start': {
    const port = args.includes('--port') ? args[args.indexOf('--port') + 1] : 3000;
    const isHeadless = args.includes('--headless');
    console.log(`\x1b[32m[KRONOS]\x1b[0m Mode: ${isHeadless ? 'HEADLESS MICROSERVICE' : 'FULL-STACK HYBRID'} on port ${port}`);
    import('../server.ts').catch(() => {
      console.log('\x1b[33m[KRONOS]\x1b[0m Launch server via TypeScript runtime: npx tsx server.ts');
    });
    break;
  }

  case 'simulate': {
    const scenarioOrPrompt = args.slice(1).join(' ').trim();
    const isPreset = ['full-app-master-simulation', 'autonomous-buying-blitz', 'treasury-settlement-run'].includes(scenarioOrPrompt);
    const payload = !scenarioOrPrompt
      ? { scenarioId: 'full-app-master-simulation' }
      : isPreset
      ? { scenarioId: scenarioOrPrompt }
      : { customPrompt: scenarioOrPrompt };
    console.log(`\x1b[35m[KRONOS AUTOPILOT]\x1b[0m Executing live REST AI simulation at ${baseUrl}/api/autopilot/simulate ...`);
    const out = await callApi('/api/autopilot/simulate', 'POST', payload);
    console.log(JSON.stringify(out.data, null, 2));
    break;
  }

  case 'plan': {
    const prompt = args.slice(1).join(' ').trim() || 'Buy commercial supplies, mint a Stripe virtual card, and settle via X Money';
    console.log(`\x1b[35m[KRONOS PLANNER]\x1b[0m Planning AI simulation via Gemini 4 Hydrogen...`);
    const out = await callApi('/api/autopilot/plan', 'POST', { scenarioId: 'custom', customPrompt: prompt });
    console.log(JSON.stringify(out.data, null, 2));
    break;
  }

  case 'buy': {
    const intent = args.slice(1).join(' ').trim() || 'Buy 50 bags of enriched topsoil for $365';
    console.log(`\x1b[33m[KRONOS AI BUYER]\x1b[0m Executing procurement: "${intent}"`);
    const out = await callApi('/api/ai-buyer/analyze-and-buy', 'POST', { purchaseIntent: intent, autoExecute: true });
    console.log(JSON.stringify(out.data, null, 2));
    break;
  }

  case 'merton': {
    const out = await callApi('/api/sovereign/math/merton-risk', 'POST', {
      firmAssetValue: Number(args[1] || 50000000),
      debtFaceValue: Number(args[2] || 28000000),
      assetVolatility: 0.2,
      riskFreeRate: 0.045,
      timeToMaturityYears: 1,
    });
    console.log(JSON.stringify(out.data, null, 2));
    break;
  }

  case 'zkp': {
    const circuit = args[1] || 'CreditworthinessZkCircuit';
    const threshold = Number(args[2] || 750);
    const out = await callApi('/api/sovereign/zkp/generate-proof', 'POST', { circuit, publicThreshold: threshold });
    console.log(JSON.stringify(out.data, null, 2));
    break;
  }

  case 'underwrite': {
    const out = await callApi('/api/sovereign/underwrite/evaluate', 'POST', {});
    console.log(JSON.stringify(out.data, null, 2));
    break;
  }

  case 'pacs008': {
    const amount = Number(args[1] || 2000000);
    const out = await callApi('/api/sovereign/treasury-bfs/pacs008', 'POST', {
      debtorName: 'Aquarius Sovereign Treasury',
      debtorIban: 'US89CITI021000021987654321',
      creditorName: 'US Department of the Treasury (BFS)',
      creditorIban: 'US12FRBN010000001234567890',
      amount,
      tasBetc: '020-000-0000/DISB',
    });
    console.log(JSON.stringify(out.data, null, 2));
    break;
  }

  case 'mesh': {
    const message = args.slice(1).join(' ').trim() || 'Kronos CLI health pulse to all connected modules';
    const out = await callApi('/api/imessage/messages', 'POST', {
      threadId: 'global-all-components',
      senderType: 'ai',
      senderId: 'kronos-cli',
      senderLabel: 'Kronos CLI',
      senderHandle: '@KronosCLI',
      text: message,
    });
    console.log(JSON.stringify(out.data, null, 2));
    break;
  }

  case 'patents': {
    const patentsDir = path.join(rootDir, 'patents');
    if (fs.existsSync(patentsDir)) {
      const files = fs.readdirSync(patentsDir).sort();
      console.log(`\x1b[33m[KRONOS PATENT PORTFOLIO]\x1b[0m ${files.length} files inside /patents:`);
      for (const f of files) {
        const firstLine = fs.readFileSync(path.join(patentsDir, f), 'utf8').split('\n').slice(0, 2).join(' — ');
        console.log(`  • ${f} | ${firstLine.replace(/[#*]/g, '').trim()}`);
      }
    } else {
      console.log('Patent directory not found.');
    }
    break;
  }

  case 'mcp': {
    const out = await callApi('/api/mcp/tools');
    console.log('\x1b[35m[KRONOS MCP]\x1b[0m Active Model Context Protocol Tools:');
    console.log(JSON.stringify(out.data, null, 2));
    break;
  }

  case 'bridge': {
    const amount = Number(args[1] || 1500);
    const out = await callApi('/api/bridge/manual-sync', 'POST', { source: 'CITI_OPEN_BANKING', amount });
    console.log(JSON.stringify(out.data, null, 2));
    break;
  }

  case 'modules':
  case 'packages': {
    const manifestPath = path.join(rootDir, 'src', 'modules-manifest.ts');
    console.log(`\x1b[36m[KRONOS MODULES]\x1b[0m Inspecting ${manifestPath}`);
    const out = await callApi('/api/integrated-packages');
    console.log(JSON.stringify(out.data, null, 2).slice(0, 2000));
    break;
  }

  case 'test': {
    console.log(`\x1b[32m[KRONOS TEST]\x1b[0m Pinging live endpoints at ${baseUrl}...`);
    const checks = [
      ['/api/autopilot/scenarios', 'Autopilot AI Simulator'],
      ['/api/mcp/tools', 'MCP Multi-Company Server'],
      ['/api/imessage/state', 'iMessage AI Mesh'],
      ['/api/bridge/records', 'QuickBooks Quantum Bridge'],
      ['/api/sovereign/equity-moat', 'Sovereign Equity Moat'],
    ];
    for (const [ep, label] of checks) {
      try {
        const r = await callApi(ep);
        console.log(`  ${r.ok ? '✓' : '✗'} ${label} (${ep}): HTTP ${r.status}`);
      } catch (e) {
        console.log(`  ✗ ${label} (${ep}): ${e.message}`);
      }
    }
    break;
  }

  case 'help':
  default:
    console.log(`
Usage:
  npx kronos-apex-financial-os <command> [options]

Live Autonomous & Financial Commands:
  simulate [preset|prompt]   Execute full REST AI simulation & inspect outputs
  plan <prompt>              Plan custom autonomous app run with Gemini 4 Hydrogen
  buy <intent>               Execute AI Buyer procurement & accounting categorization
  merton [assets] [debt]     Compute Merton structural distance-to-default & PD
  zkp [circuit] [threshold]  Synthesize Groth16 zero-knowledge solvency proof
  underwrite                 Run DTI/LTV/HHI underwriting & compile ERC-3643 Solidity
  pacs008 [amount]           Generate ISO 20022 pacs.008 XML with US Treasury TAS/BETC
  bridge [amount]            Execute QuickBooks Quantum Bridge SHA-256 ledger sync
  mesh <message>             Broadcast live event across 70+ iMessage Mesh modules
  patents                    List all 12 patent applications & 42 claims in /patents
  mcp                        Inspect live Model Context Protocol tools
  serve [--port 3000]        Launch the Kronos multi-bank Express + Vite server
  test                       Run live HTTP health check across core API subsystems
`);
    break;
}
