import fs from 'fs';
import path from 'path';
import { WorkbenchCatalog, ParsedSpec, EndpointDef, XsdComplexType, ParsedHeaderSummary, CitiResponseRecord } from './parser';

function writeFileIfChanged(filePath: string, content: string) {
  if (fs.existsSync(filePath)) {
    try {
      const existing = fs.readFileSync(filePath, 'utf-8');
      if (existing === content) return;
    } catch {
      // Rewrite on read error
    }
  }
  fs.writeFileSync(filePath, content, 'utf-8');
}

export function aggregateCatalogHeaders(specs: ParsedSpec[]): ParsedHeaderSummary[] {
  const agg = new Map<string, ParsedHeaderSummary>();
  for (const spec of specs || []) {
    const hdrs = spec.parsedHeaders || [];
    for (const h of hdrs) {
      const key = h.name.toLowerCase();
      if (!agg.has(key)) {
        agg.set(key, {
          name: h.name,
          envKey: h.envKey,
          inLocations: [...h.inLocations],
          requiredInCount: h.requiredInCount,
          endpointCount: h.endpointCount,
          sampleValues: [...h.sampleValues],
          descriptions: [...h.descriptions],
          markets: [...h.markets],
          apis: [...h.apis],
        });
      } else {
        const cur = agg.get(key)!;
        if (spec.format === 'citi_catalog' && h.envKey.startsWith('CITI_HEADER_')) {
          cur.envKey = h.envKey;
        }
        cur.requiredInCount += h.requiredInCount;
        cur.endpointCount += h.endpointCount;
        for (const v of h.sampleValues) {
          if (!cur.sampleValues.includes(v) && cur.sampleValues.length < 12) cur.sampleValues.push(v);
        }
        for (const d of h.descriptions) {
          if (!cur.descriptions.includes(d) && cur.descriptions.length < 5) cur.descriptions.push(d);
        }
        for (const m of h.markets) {
          if (!cur.markets.includes(m)) cur.markets.push(m);
        }
        for (const a of h.apis) {
          if (!cur.apis.includes(a) && cur.apis.length < 20) cur.apis.push(a);
        }
      }
    }
  }
  return Array.from(agg.values()).sort((a, b) => b.endpointCount - a.endpointCount);
}

export function generateAllArtifacts(
  catalog: WorkbenchCatalog,
  outputDir: string
): { filesGenerated: string[] } {
  const generatedFiles: string[] = [];

  const dataDir = path.join(outputDir, 'data');
  const configsDir = path.join(outputDir, 'configs');
  const componentsDir = path.join(outputDir, 'components');

  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(configsDir, { recursive: true });
  fs.mkdirSync(componentsDir, { recursive: true });

  // 1. Build unified OpenAPI 3.1.0 Document combining ALL specs, schemas, headers, and Citi responses
  const openApiDoc = buildOpenApi310Document(catalog);
  const openApiPrettyJson = JSON.stringify(openApiDoc, null, 2);

  const catalogPath = path.join(dataDir, 'workbench-catalog.json');
  fs.writeFileSync(catalogPath, openApiPrettyJson, 'utf-8');
  generatedFiles.push(catalogPath);

  // 1.1 Save openapi.json to the api-workbench root directory and workspace root
  const openApiRootPath = path.join(outputDir, '../openapi.json');
  fs.writeFileSync(openApiRootPath, openApiPrettyJson, 'utf-8');
  generatedFiles.push(openApiRootPath);

  const workspaceRootOpenApiPath = path.join(process.cwd(), 'openapi.json');
  fs.writeFileSync(workspaceRootOpenApiPath, openApiPrettyJson, 'utf-8');
  generatedFiles.push(workspaceRootOpenApiPath);

  // 1a. Save compact explorer-operations.json for fast UI explorer loading
  const explorerOpsPath = path.join(dataDir, 'explorer-operations.json');
  const explorerOps: any[] = [];
  for (const [pathKey, pathItem] of Object.entries<any>(openApiDoc.paths || {})) {
    for (const [mKey, opObj] of Object.entries<any>(pathItem || {})) {
      if (!opObj || typeof opObj !== 'object' || Array.isArray(opObj)) continue;
      if (!['get', 'post', 'put', 'delete', 'patch', 'options', 'head'].includes(mKey.toLowerCase())) continue;
      const respSuccess = opObj.responses?.['200'] || opObj.responses?.['201'] || opObj.responses?.['default'];
      const rawExample =
        respSuccess?.content?.['application/json']?.example ??
        respSuccess?.content?.['application/json']?.schema?.example ??
        respSuccess?.example ??
        respSuccess?.schema?.example;
      const respStatus = opObj.responses?.['201'] && !opObj.responses?.['200'] ? 201 : 200;

      explorerOps.push({
        path: opObj['x-original-path'] || pathKey,
        openApiPath: pathKey,
        method: mKey.toUpperCase(),
        summary: opObj.summary,
        parameters: opObj.parameters || [],
        requestBody: opObj.requestBody,
        servers: opObj.servers,
        market: opObj['x-market'],
        apiTitle: opObj['x-api-title'],
        specTitle: opObj['x-spec-title'],
        responseExample: rawExample,
        responseStatus: respStatus,
      });
    }
  }
  fs.writeFileSync(explorerOpsPath, JSON.stringify({ total: explorerOps.length, operations: explorerOps }), 'utf-8');
  generatedFiles.push(explorerOpsPath);

  // 1b. Save data/workbench-manifest.json for multi-spec manifest metadata (strip heavy rawSchemas)
  const manifestPath = path.join(dataDir, 'workbench-manifest.json');
  const compactManifest: WorkbenchCatalog = {
    ...catalog,
    parsedHeaders: catalog.parsedHeaders || aggregateCatalogHeaders(catalog.specs),
    specs: catalog.specs.map(({ rawSchemas: _rawSchemas, ...specWithoutRaw }) => ({
      ...specWithoutRaw,
      ...(specWithoutRaw.citiCatalog ? {
        citiCatalog: {
          ...specWithoutRaw.citiCatalog,
          apis: specWithoutRaw.citiCatalog.apis.map(({ exampleResponses: _er, ...apiRest }) => apiRest),
        },
      } : {}),
    })),
  };
  fs.writeFileSync(manifestPath, JSON.stringify(compactManifest), 'utf-8');
  generatedFiles.push(manifestPath);

  // 1c. Save data/sovereign-mock-database.postman_collection.json with pre & post scripts
  const postmanFilePath = path.join(dataDir, 'sovereign-mock-database.postman_collection.json');
  const postmanCollectionObj = generatePostmanCollectionFromOpenApi(openApiDoc);
  const postmanJson = JSON.stringify(postmanCollectionObj, null, 2);
  fs.writeFileSync(postmanFilePath, postmanJson, 'utf-8');
  generatedFiles.push(postmanFilePath);

  const rootPostmanPath = path.join(outputDir, '../sovereign-mock-database.postman_collection.json');
  fs.writeFileSync(rootPostmanPath, postmanJson, 'utf-8');
  generatedFiles.push(rootPostmanPath);

  // 1d. Save data/specs-summary.json
  const summaryPath = path.join(dataDir, 'specs-summary.json');
  const summaryData = {
    generatedAt: catalog.generatedAt,
    totalSpecs: catalog.totalSpecs,
    totalEndpoints: catalog.totalEndpoints,
    totalXsdTypes: catalog.totalXsdTypes,
    totalServers: catalog.totalServers,
    totalHeaders: compactManifest.parsedHeaders?.length || 0,
    totalCitiResponses: compactManifest.totalCitiResponses || 0,
    specs: catalog.specs.map(s => ({
      id: s.id,
      fileName: s.fileName,
      format: s.format,
      title: s.title,
      version: s.version,
      endpointCount: s.endpoints.length,
      serverCount: s.servers.length,
      schemasCount: s.schemasCount,
      tags: s.tags,
    })),
  };
  fs.writeFileSync(summaryPath, JSON.stringify(summaryData, null, 2), 'utf-8');
  generatedFiles.push(summaryPath);

  // 2. Generate configs/environments.ts
  const envPath = path.join(configsDir, 'environments.ts');
  const envContent = generateEnvironmentsCode(catalog.specs);
  writeFileIfChanged(envPath, envContent);
  generatedFiles.push(envPath);

  // 3. Generate configs/api-clients.ts
  const clientPath = path.join(configsDir, 'api-clients.ts');
  const clientContent = generateApiClientsCode(catalog.specs);
  writeFileIfChanged(clientPath, clientContent);
  generatedFiles.push(clientPath);

  // 4. Generate components/types.ts
  const typesPath = path.join(componentsDir, 'types.ts');
  const typesContent = generateTypesCode(catalog.specs);
  writeFileIfChanged(typesPath, typesContent);
  generatedFiles.push(typesPath);

  // 5. Generate components/GeneratedApiExplorer.tsx
  const explorerPath = path.join(componentsDir, 'GeneratedApiExplorer.tsx');
  const explorerContent = generateApiExplorerComponentCode();
  writeFileIfChanged(explorerPath, explorerContent);
  generatedFiles.push(explorerPath);

  // 6. Generate components/GeneratedXsdViewer.tsx
  const xsdViewerPath = path.join(componentsDir, 'GeneratedXsdViewer.tsx');
  const xsdViewerContent = generateXsdViewerComponentCode();
  writeFileIfChanged(xsdViewerPath, xsdViewerContent);
  generatedFiles.push(xsdViewerPath);

  // 7. Generate README.md
  const readmePath = path.join(outputDir, 'README.md');
  const readmeContent = `# Automated Multi-Spec API & XSD Workbench - Generated Artifacts

This directory contains automated TypeScript clients, React components, and schema definitions generated by the Multi-Spec Workbench Generator.

## Directory Layout
- **\`data/workbench-catalog.json\`**: Comprehensive catalog of all ${catalog.totalSpecs} scanned specs, ${catalog.totalEndpoints} endpoints, and ${catalog.totalXsdTypes} XSD types.
- **\`data/specs-summary.json\`**: Lightweight summary index.
- **\`configs/environments.ts\`**: Server base URLs and environment mappings (Sandbox, Production, Mock).
- **\`configs/api-clients.ts\`**: Typed HTTP client configured with bearer token, API key, and custom header injection.
- **\`components/types.ts\`**: Generated TypeScript interfaces for data models and request/response payloads.
- **\`components/GeneratedApiExplorer.tsx\`**: Standalone React interactive endpoint testing component.
- **\`components/GeneratedXsdViewer.tsx\`**: Standalone React XSD XML schema visualizer & payload generator.

## Usage Example
\`\`\`typescript
import { createWorkbenchClient } from './configs/api-clients';

const client = createWorkbenchClient({
  baseUrl: 'https://sandbox.api.citibank.com',
  apiKey: 'YOUR_API_KEY',
  bearerToken: 'YOUR_BEARER_TOKEN'
});

const result = await client.request({
  method: 'GET',
  path: '/v1/accounts',
});
console.log(result);
\`\`\`
`;
  fs.writeFileSync(readmePath, readmeContent, 'utf-8');
  generatedFiles.push(readmePath);

  return { filesGenerated: generatedFiles };
}

function generateEnvironmentsCode(specs: ParsedSpec[]): string {
  const envMap: Record<string, any> = {};

  for (const s of specs) {
    if (s.servers && s.servers.length > 0) {
      envMap[s.id] = {
        title: s.title,
        format: s.format,
        servers: s.servers,
      };
    }
  }

  return `/**
 * Auto-generated Environments & Base URLs
 * Generated: ${new Date().toISOString()}
 */

export interface ServerConfig {
  url: string;
  description: string;
  environment: 'production' | 'sandbox' | 'mock' | 'custom';
}

export interface SpecEnvironments {
  title: string;
  format: string;
  servers: ServerConfig[];
}

export const SPEC_ENVIRONMENTS: Record<string, SpecEnvironments> = ${JSON.stringify(envMap, null, 2)};

export function getDefaultBaseUrl(specId: string): string {
  const spec = SPEC_ENVIRONMENTS[specId];
  if (!spec || !spec.servers || spec.servers.length === 0) {
    return 'https://sandbox.api.example.com';
  }
  const sandbox = spec.servers.find(s => s.environment === 'sandbox');
  return (sandbox || spec.servers[0]).url;
}
`;
}

function generateApiClientsCode(specs: ParsedSpec[]): string {
  return `/**
 * Auto-generated Multi-Spec API Client
 * Generated: ${new Date().toISOString()}
 */

export interface ClientConfig {
  baseUrl: string;
  apiKey?: string;
  bearerToken?: string;
  customHeaders?: Record<string, string>;
  timeoutMs?: number;
}

export interface RequestOptions {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'OPTIONS' | 'HEAD';
  path: string;
  queryParams?: Record<string, any>;
  pathParams?: Record<string, any>;
  headers?: Record<string, string>;
  body?: any;
}

export interface ApiResponse<T = any> {
  ok: boolean;
  status: number;
  statusText: string;
  data: T;
  headers: Record<string, string>;
  durationMs: number;
}

export class WorkbenchApiClient {
  private config: ClientConfig;

  constructor(config: ClientConfig) {
    this.config = {
      timeoutMs: 30000,
      ...config,
    };
  }

  public updateConfig(newConfig: Partial<ClientConfig>) {
    this.config = { ...this.config, ...newConfig };
  }

  public async request<T = any>(options: RequestOptions): Promise<ApiResponse<T>> {
    let targetUrl = options.path;

    // Substitute path params
    if (options.pathParams) {
      for (const [key, val] of Object.entries(options.pathParams)) {
        targetUrl = targetUrl.replace(new RegExp(\`\\\\{\${key}\\\\}|:\${key}\`, 'g'), encodeURIComponent(String(val)));
      }
    }

    if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
      const base = this.config.baseUrl.endsWith('/') ? this.config.baseUrl.slice(0, -1) : this.config.baseUrl;
      const subPath = targetUrl.startsWith('/') ? targetUrl : \`/\${targetUrl}\`;
      targetUrl = \`\${base}\${subPath}\`;
    }

    if (options.queryParams && Object.keys(options.queryParams).length > 0) {
      const urlObj = new URL(targetUrl);
      for (const [k, v] of Object.entries(options.queryParams)) {
        if (v !== undefined && v !== null && v !== '') {
          urlObj.searchParams.append(k, String(v));
        }
      }
      targetUrl = urlObj.toString();
    }

    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...this.config.customHeaders,
      ...options.headers,
    };

    if (this.config.apiKey) {
      headers['x-api-key'] = this.config.apiKey;
    }

    if (this.config.bearerToken) {
      headers['Authorization'] = \`Bearer \${this.config.bearerToken}\`;
    }

    const startTime = performance.now();

    const fetchInit: RequestInit = {
      method: options.method,
      headers,
    };

    if (options.body && ['POST', 'PUT', 'PATCH'].includes(options.method)) {
      fetchInit.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
    }

    try {
      const res = await fetch(targetUrl, fetchInit);
      const durationMs = Math.round(performance.now() - startTime);

      const respHeaders: Record<string, string> = {};
      res.headers.forEach((val, key) => {
        respHeaders[key] = val;
      });

      let data: any;
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        try {
          data = await res.json();
        } catch {
          data = await res.text();
        }
      } else {
        data = await res.text();
      }

      return {
        ok: res.ok,
        status: res.status,
        statusText: res.statusText,
        data,
        headers: respHeaders,
        durationMs,
      };
    } catch (err: any) {
      const durationMs = Math.round(performance.now() - startTime);
      return {
        ok: false,
        status: 0,
        statusText: err.name || 'Network Error',
        data: { error: err.message } as any,
        headers: {},
        durationMs,
      };
    }
  }
}

export function createWorkbenchClient(config: ClientConfig): WorkbenchApiClient {
  return new WorkbenchApiClient(config);
}
`;
}

function generateTypesCode(specs: ParsedSpec[]): string {
  let code = `/**
 * Auto-generated TypeScript Definitions from Multi-Spec Catalog
 * Generated: ${new Date().toISOString()}
 */

export interface GenericApiPayload {
  [key: string]: any;
}
`;

  for (const spec of specs) {
    const cleanSpecName = spec.id.replace(/[^a-zA-Z0-9]/g, '');

    // Generate models for schemas
    if (spec.rawSchemas && Object.keys(spec.rawSchemas).length > 0) {
      code += `\n/* =========================================================\n * Models for: ${spec.title} (${spec.fileName})\n * ========================================================= */\n`;
      for (const [schemaName, schemaObj] of Object.entries<any>(spec.rawSchemas)) {
        const cleanName = `${cleanSpecName}_${schemaName.replace(/[^a-zA-Z0-9]/g, '')}`;
        if (!schemaObj || typeof schemaObj !== 'object') continue;

        code += `\n/**\n * ${schemaObj.description || schemaName}\n */\n`;
        code += `export interface ${cleanName} {\n`;

        const props = schemaObj.properties || {};
        const required = Array.isArray(schemaObj.required) ? schemaObj.required : [];

        if (Object.keys(props).length === 0) {
          code += `  [key: string]: any;\n`;
        } else {
          for (const [propName, propObj] of Object.entries<any>(props)) {
            const isReq = required.includes(propName);
            let propType = 'string';
            if (propObj.type === 'integer' || propObj.type === 'number') propType = 'number';
            else if (propObj.type === 'boolean') propType = 'boolean';
            else if (propObj.type === 'array') propType = 'any[]';
            else if (propObj.type === 'object') propType = 'Record<string, any>';
            else if (propObj.$ref) propType = 'any';

            code += `  /** ${propObj.description || ''} */\n`;
            const isValidId = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(propName);
            const safeKey = isValidId ? propName : JSON.stringify(propName);
            code += `  ${safeKey}${isReq ? '' : '?'}: ${propType};\n`;
          }
        }
        code += `}\n`;
      }
    }

    // Generate models for XSD
    if (spec.xsdDetails && spec.xsdDetails.complexTypes.length > 0) {
      code += `\n/* =========================================================\n * XSD Types for: ${spec.fileName}\n * ========================================================= */\n`;
      for (const ct of spec.xsdDetails.complexTypes.slice(0, 50)) { // top 50 to avoid overly giant file
        const cleanCtName = ct.name.replace(/[^a-zA-Z0-9]/g, '');
        code += `\n/**\n * XSD ComplexType: ${ct.name}\n * ${ct.documentation || ''}\n */\n`;
        code += `export interface ${cleanCtName} {\n`;
        if (ct.elements.length === 0 && ct.attributes.length === 0) {
          code += `  [key: string]: any;\n`;
        } else {
          for (const el of ct.elements) {
            code += `  /** ${el.documentation || ''} (min: ${el.minOccurs}, max: ${el.maxOccurs}) */\n`;
            code += `  ${el.name}?: string | any;\n`;
          }
          for (const attr of ct.attributes) {
            code += `  /** Attribute: ${attr.documentation || ''} */\n`;
            code += `  '@_${attr.name}'?: string;\n`;
          }
        }
        code += `}\n`;
      }
    }
  }

  return code;
}

function generateApiExplorerComponentCode(): string {
  return `import React, { useState, useEffect, useRef } from 'react';
import { Play, Copy, Check, Terminal, Globe, Send, RefreshCw, Compass, Search, Download, Square, ChevronDown, ChevronRight, Zap } from 'lucide-react';

const DEFAULT_SAMPLE_OPERATIONS = [
  { path: '/v1/accounts', method: 'GET', summary: 'List customer deposit and loan accounts', parameters: [{ name: 'limit', in: 'query', default: '25' }] },
  { path: '/v1/accounts/{accountId}', method: 'GET', summary: 'Retrieve account details and current ledger balance', parameters: [{ name: 'accountId', in: 'path', default: 'act_1001' }] },
  { path: '/v1/transfers', method: 'POST', summary: 'Initiate domestic ACH or wire transfer', parameters: [], requestBody: { content: { 'application/json': { schema: { example: { amount: 1500, currency: 'USD', destination: 'act_2002' } } } } } },
  { path: '/v1/statements', method: 'GET', summary: 'Query monthly bank statements and retrieval hashes', parameters: [{ name: 'year', in: 'query', default: '2026' }] },
];

export interface EndpointRunnerProps {
  specTitle: string;
  baseUrl: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  summary?: string;
  parameters?: Array<{ name: string; in: string; required?: boolean; type?: string; default?: any }>;
  defaultBody?: any;
  onExecute?: (options: any) => Promise<any>;
}

export const GeneratedApiEndpointTester: React.FC<EndpointRunnerProps> = ({
  specTitle,
  baseUrl,
  path,
  method,
  summary,
  parameters = [],
  defaultBody,
  onExecute,
}) => {
  const [targetUrl, setTargetUrl] = useState(baseUrl);
  const [paramValues, setParamValues] = useState<Record<string, string>>({});
  const [bodyText, setBodyText] = useState(defaultBody ? JSON.stringify(defaultBody, null, 2) : '');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setTargetUrl(baseUrl);
    const nextParams: Record<string, string> = {};
    for (const p of parameters) {
      if (p && p.name && (p as any).example !== undefined) {
        nextParams[p.name] = typeof (p as any).example === 'string' ? (p as any).example : String((p as any).example);
      } else if (p && p.name && p.default !== undefined) {
        nextParams[p.name] = String(p.default);
      }
    }
    setParamValues(nextParams);
    setBodyText(defaultBody ? JSON.stringify(defaultBody, null, 2) : '');
    setResponse(null);
  }, [baseUrl, path, method, defaultBody, parameters]);

  const handleParamChange = (name: string, val: string) => {
    setParamValues(prev => ({ ...prev, [name]: val }));
  };

  const handleRun = async () => {
    setLoading(true);
    setResponse(null);

    const queryParams: Record<string, string> = {};
    const pathParams: Record<string, string> = {};
    const headers: Record<string, string> = {};

    parameters.forEach(p => {
      const val = paramValues[p.name];
      if (val !== undefined && val !== '') {
        if (p.in === 'path') pathParams[p.name] = val;
        else if (p.in === 'query') queryParams[p.name] = val;
        else if (p.in === 'header') headers[p.name] = val;
      }
    });

    let bodyPayload: any = undefined;
    if (['POST', 'PUT', 'PATCH'].includes(method) && bodyText) {
      try {
        bodyPayload = JSON.parse(bodyText);
      } catch {
        bodyPayload = bodyText;
      }
    }

    if (onExecute) {
      try {
        const res = await onExecute({
          baseUrl: targetUrl,
          path,
          method,
          queryParams,
          pathParams,
          headers,
          body: bodyPayload,
        });
        setResponse(res);
      } catch (err: any) {
        setResponse({ ok: false, error: err.message });
      }
    } else {
      setTimeout(() => {
        setResponse({
          ok: true,
          status: 200,
          statusText: 'OK (Mock)',
          data: {
            message: 'Endpoint executed successfully in mock preview environment',
            endpoint: path,
            method,
            timestamp: new Date().toISOString(),
          },
          durationMs: 42,
        });
        setLoading(false);
      }, 500);
      return;
    }

    setLoading(false);
  };

  const copyCurl = () => {
    const curl = 'curl -X ' + method + ' "' + targetUrl + path + '" -H "Content-Type: application/json"';
    navigator.clipboard.writeText(curl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getMethodBadgeClass = () => {
    if (method === 'GET') return 'bg-blue-500/20 text-blue-400 border border-blue-500/30';
    if (method === 'POST') return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
    if (method === 'PUT') return 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
    return 'bg-rose-500/20 text-rose-400 border border-rose-500/30';
  };

  const getStatusClass = () => {
    if (!response) return '';
    return 'font-mono font-bold px-1.5 py-0.5 rounded text-[11px] ' + (response.ok ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400');
  };

  return (
    <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 space-y-4 text-white">
      <div className="flex items-center justify-between border-b border-[#30363D] pb-3">
        <div className="flex items-center space-x-3">
          <span className={'px-2.5 py-1 rounded text-xs font-bold ' + getMethodBadgeClass()}>
            {method}
          </span>
          <span className="font-mono text-sm text-gray-200">{path}</span>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={copyCurl}
            className="flex items-center space-x-1 px-2.5 py-1 bg-[#21262D] hover:bg-[#30363D] text-xs text-gray-300 rounded border border-[#30363D]"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>cURL</span>
          </button>
          <button
            onClick={handleRun}
            disabled={loading}
            className="flex items-center space-x-1.5 px-3 py-1 bg-[#238636] hover:bg-[#2ea043] text-xs font-medium text-white rounded transition"
          >
            {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>Run Test</span>
          </button>
        </div>
      </div>

      {summary && <p className="text-xs text-gray-400">{summary}</p>}

      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1">Target Base URL</label>
        <input
          type="text"
          value={targetUrl}
          onChange={(e) => setTargetUrl(e.target.value)}
          className="w-full bg-[#0D1117] border border-[#30363D] rounded px-3 py-1.5 text-xs text-gray-200 font-mono focus:border-blue-500 outline-none"
        />
      </div>

      {parameters.length > 0 && (
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-gray-300">Parameters ({parameters.length})</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {parameters.map((p) => (
              <div key={p.name} className="bg-[#0D1117] p-2 rounded border border-[#30363D]">
                <div className="flex justify-between items-center text-[11px] mb-1">
                  <span className="font-mono text-blue-400">{p.name}</span>
                  <span className="text-gray-500 text-[10px] uppercase">{p.in}</span>
                </div>
                <input
                  type="text"
                  placeholder={p.default || ('value for ' + p.name)}
                  value={paramValues[p.name] || ''}
                  onChange={(e) => handleParamChange(p.name, e.target.value)}
                  className="w-full bg-[#161B22] border border-[#30363D] rounded px-2 py-1 text-xs text-gray-200 font-mono outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {['POST', 'PUT', 'PATCH'].includes(method) && (
        <div>
          <label className="block text-xs font-semibold text-gray-300 mb-1">Request Body (JSON)</label>
          <textarea
            rows={4}
            value={bodyText}
            onChange={(e) => setBodyText(e.target.value)}
            className="w-full bg-[#0D1117] border border-[#30363D] rounded p-2 text-xs font-mono text-emerald-300 outline-none"
          />
        </div>
      )}

      {response && (
        <div className="bg-[#0D1117] border border-[#30363D] rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between text-xs border-b border-[#30363D] pb-1.5">
            <span className="font-medium text-gray-400">Response</span>
            <div className="flex items-center space-x-2">
              <span className={getStatusClass()}>
                {response.status || (response.ok ? '200 OK' : 'FAILED')}
              </span>
              {response.durationMs !== undefined && (
                <span className="text-gray-500 text-[11px]">{response.durationMs}ms</span>
              )}
            </div>
          </div>
          <pre className="text-[11px] font-mono text-gray-300 max-h-60 overflow-auto whitespace-pre-wrap">
            {JSON.stringify(response.data || response, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};

export const GeneratedApiExplorer: React.FC = () => {
  const [search, setSearch] = useState('');
  const [operations, setOperations] = useState<Array<{ path: string; method: string; summary?: string; parameters?: any[]; requestBody?: any; servers?: any[]; market?: string; apiTitle?: string; specTitle?: string }>>(DEFAULT_SAMPLE_OPERATIONS);
  const [activeOp, setActiveOp] = useState<any>(DEFAULT_SAMPLE_OPERATIONS[0] || null);
  const [viewMode, setViewMode] = useState<'single' | 'batch'>('single');
  const [baseUrlOverride, setBaseUrlOverride] = useState('');
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchResults, setBatchResults] = useState<any[]>([]);
  const [batchProgress, setBatchProgress] = useState<{ completed: number; total: number }>({ completed: 0, total: 0 });
  const [batchSummary, setBatchSummary] = useState<any>(null);
  const [batchStatusFilter, setBatchStatusFilter] = useState<'all' | '2xx' | 'http-error' | 'network'>('all');
  const [batchResultSearch, setBatchResultSearch] = useState('');
  const [expandedIndices, setExpandedIndices] = useState<Record<number, boolean>>({});
  const [visibleLimit, setVisibleLimit] = useState(100);
  const [copiedAll, setCopiedAll] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchJsonWithRetry = async (url: string, attempts = 3): Promise<any | null> => {
      for (let i = 0; i < attempts; i++) {
        try {
          const res = await fetch(url);
          const ct = res.headers.get('content-type') || '';
          if (res.ok && ct.includes('application/json')) {
            return await res.json();
          }
          if (res.status === 502 || res.status === 503 || res.status === 504 || !ct.includes('application/json')) {
            await new Promise(r => setTimeout(r, 700 * (i + 1)));
            continue;
          }
        } catch {
          await new Promise(r => setTimeout(r, 700 * (i + 1)));
        }
      }
      return null;
    };

    const loadOperations = async () => {
      const fastData = await fetchJsonWithRetry('/api/workbench/explorer-ops');
      if (!cancelled && fastData && Array.isArray(fastData.operations) && fastData.operations.length > 0) {
        setOperations(fastData.operations);
        setActiveOp(fastData.operations[0]);
        return;
      }

      const catalog = await fetchJsonWithRetry('/api/workbench/catalog');
      if (!cancelled && catalog && catalog.paths) {
        const loadedOps: Array<{ path: string; method: string; summary?: string; parameters?: any[]; requestBody?: any; servers?: any[]; market?: string; apiTitle?: string; specTitle?: string }> = [];
        for (const [pathKey, pathItem] of Object.entries(catalog.paths)) {
          for (const [mKey, opObj] of Object.entries(pathItem as Record<string, any>)) {
            if (typeof opObj === 'object' && opObj !== null && !Array.isArray(opObj)) {
              loadedOps.push({
                path: (opObj as any)['x-original-path'] || pathKey,
                method: mKey.toUpperCase(),
                summary: (opObj as any).summary,
                parameters: (opObj as any).parameters,
                requestBody: (opObj as any).requestBody,
                servers: (opObj as any).servers,
                market: (opObj as any)['x-market'],
                apiTitle: (opObj as any)['x-api-title'],
                specTitle: (opObj as any)['x-spec-title'],
              });
            }
          }
        }
        if (loadedOps.length > 0) {
          setOperations(loadedOps);
          setActiveOp(loadedOps[0]);
        }
      }
    };

    loadOperations();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredOps = operations.filter(op =>
    op.path.toLowerCase().includes(search.toLowerCase()) ||
    op.method.toLowerCase().includes(search.toLowerCase()) ||
    (op.summary && op.summary.toLowerCase().includes(search.toLowerCase())) ||
    (op.market && op.market.toLowerCase().includes(search.toLowerCase())) ||
    (op.apiTitle && op.apiTitle.toLowerCase().includes(search.toLowerCase())) ||
    (op.specTitle && op.specTitle.toLowerCase().includes(search.toLowerCase()))
  );

  const handleExecute = async (options: any) => {
    let resolvedPath = String(options.path || '/');
    if (options.pathParams) {
      for (const [k, v] of Object.entries(options.pathParams)) {
        resolvedPath = resolvedPath.replace(new RegExp(\`\\\\{\${k}\\\\}|:\${k}\`, 'g'), encodeURIComponent(String(v)));
      }
    }
    const cleanBase = String(options.baseUrl || '').replace(/\\/$/, '');
    const cleanPath = resolvedPath.startsWith('/') ? resolvedPath : '/' + resolvedPath;
    const response = await fetch('/api/workbench/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: cleanBase + cleanPath,
        method: options.method,
        headers: options.headers,
        queryParams: options.queryParams,
        body: options.body
      })
    });
    return response.json();
  };

  const handleStopBatch = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setBatchRunning(false);
  };

  const handleCallAllEndpoints = async () => {
    if (batchRunning) {
      handleStopBatch();
      return;
    }

    const targets = search.trim() ? filteredOps : operations;
    if (targets.length === 0) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setViewMode('batch');
    setBatchRunning(true);
    setBatchResults([]);
    setBatchSummary(null);
    setExpandedIndices({ 0: true, 1: true, 2: true });
    setVisibleLimit(100);
    setBatchProgress({ completed: 0, total: targets.length });

    try {
      const response = await fetch('/api/workbench/execute-all/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          endpoints: search.trim() ? targets : undefined,
          baseUrlOverride: baseUrlOverride.trim() || undefined,
          concurrency: 25,
          timeoutMs: 3000,
        }),
      });

      if (!response.body) {
        const fallbackRes = await fetch('/api/workbench/execute-all', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            endpoints: search.trim() ? targets : undefined,
            baseUrlOverride: baseUrlOverride.trim() || undefined,
            concurrency: 25,
            timeoutMs: 3000,
          }),
        });
        const data = await fallbackRes.json();
        setBatchResults(data.results || []);
        setBatchSummary(data);
        setBatchProgress({ completed: data.executedCount || 0, total: data.totalRequested || targets.length });
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const collected: any[] = [];
      let lastFlush = performance.now();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const evt = JSON.parse(trimmed);
            if (evt.type === 'start') {
              setBatchProgress({ completed: 0, total: evt.total || targets.length });
            } else if (evt.type === 'result') {
              collected.push(evt.result);
              if (performance.now() - lastFlush > 120 || evt.completed === evt.total) {
                setBatchResults([...collected]);
                setBatchProgress({ completed: evt.completed, total: evt.total });
                lastFlush = performance.now();
              }
            } else if (evt.type === 'done') {
              setBatchResults([...collected]);
              setBatchProgress({ completed: evt.executedCount, total: evt.totalRequested });
              setBatchSummary(evt);
            }
          } catch {
            // Skip malformed NDJSON chunk
          }
        }
      }
      setBatchResults([...collected]);
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setBatchSummary({ error: err?.message || 'Batch execution failed' });
      }
    } finally {
      setBatchRunning(false);
      abortRef.current = null;
    }
  };

  const filteredBatchResults = batchResults.filter(r => {
    if (batchStatusFilter === '2xx' && !(r.status >= 200 && r.status < 400)) return false;
    if (batchStatusFilter === 'http-error' && !(r.status >= 400)) return false;
    if (batchStatusFilter === 'network' && r.status !== 0) return false;
    if (batchResultSearch.trim()) {
      const q = batchResultSearch.toLowerCase();
      const bodyStr = typeof r.data === 'string' ? r.data : JSON.stringify(r.data || '');
      return (
        String(r.path || '').toLowerCase().includes(q) ||
        String(r.method || '').toLowerCase().includes(q) ||
        String(r.status || '').includes(q) ||
        String(r.apiTitle || '').toLowerCase().includes(q) ||
        String(r.specTitle || '').toLowerCase().includes(q) ||
        bodyStr.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCopyAllResponses = () => {
    navigator.clipboard.writeText(JSON.stringify({
      summary: batchSummary,
      totalResults: batchResults.length,
      results: batchResults,
    }, null, 2));
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleDownloadResponses = () => {
    const blob = new Blob(
      [JSON.stringify({ generatedAt: new Date().toISOString(), summary: batchSummary, results: batchResults }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workbench-all-endpoint-responses.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeDefaultBody =
    activeOp?.requestBody?.content?.['application/json']?.example ??
    activeOp?.requestBody?.content?.['application/json']?.schema?.example ??
    {};

  const okCount = batchResults.filter(r => r.status >= 200 && r.status < 400).length;
  const httpErrCount = batchResults.filter(r => r.status >= 400).length;
  const netErrCount = batchResults.filter(r => !r.status || r.status === 0).length;

  return (
    <div className="bg-[#161B22] border border-[#30363D] rounded-xl overflow-hidden text-white flex flex-col h-[680px]">
      {/* Batch Execution Action Strip */}
      <div className="px-3.5 py-2.5 bg-[#0D1117] border-b border-[#30363D] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <button
            onClick={handleCallAllEndpoints}
            className={'flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow ' + (
              batchRunning
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white'
            )}
          >
            {batchRunning ? <Square className="w-3.5 h-3.5 fill-current" /> : <Zap className="w-3.5 h-3.5 fill-current" />}
            <span>
              {batchRunning
                ? 'Stop (' + batchProgress.completed + '/' + batchProgress.total + ')'
                : 'Call All Endpoints (' + (search.trim() ? filteredOps.length : operations.length) + ')'}
            </span>
          </button>

          <div className="flex bg-[#161B22] rounded-lg p-0.5 border border-[#30363D] text-[11px]">
            <button
              onClick={() => setViewMode('single')}
              className={'px-2.5 py-1 rounded font-semibold transition ' + (viewMode === 'single' ? 'bg-[#21262D] text-white' : 'text-gray-400 hover:text-white')}
            >
              Single Tester
            </button>
            <button
              onClick={() => setViewMode('batch')}
              className={'px-2.5 py-1 rounded font-semibold transition ' + (viewMode === 'batch' ? 'bg-emerald-600/30 text-emerald-300' : 'text-gray-400 hover:text-white')}
            >
              All Responses ({batchResults.length})
            </button>
          </div>
        </div>

        <div className="flex items-center space-x-1.5">
          <input
            type="text"
            placeholder="Optional Base URL override (blank = spec default)"
            value={baseUrlOverride}
            onChange={(e) => setBaseUrlOverride(e.target.value)}
            className="w-56 sm:w-64 bg-[#161B22] border border-[#30363D] rounded px-2.5 py-1 text-[11px] font-mono text-indigo-300 outline-none focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={() => setBaseUrlOverride(baseUrlOverride === 'http://127.0.0.1:3000' ? '' : 'http://127.0.0.1:3000')}
            className={'px-2 py-1 rounded text-[10px] font-mono border transition ' + (
              baseUrlOverride === 'http://127.0.0.1:3000'
                ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200'
                : 'bg-[#161B22] border-[#30363D] text-gray-400 hover:text-white'
            )}
          >
            :3000
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row min-h-0">
        <div className="w-full md:w-80 border-r border-[#30363D] flex flex-col h-full bg-[#0D1117]">
          <div className="p-3 border-b border-[#30363D]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-gray-400" />
              <input
                type="text"
                placeholder={'Filter ' + operations.length + ' endpoints...'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#161B22] border border-[#30363D] rounded px-8 py-1.5 text-xs text-gray-200 outline-none"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-[#30363D]">
            {filteredOps.slice(0, 250).map((op, idx) => (
              <button
                key={op.path + '-' + op.method + '-' + idx}
                onClick={() => { setActiveOp(op); setViewMode('single'); }}
                className={'w-full text-left p-3 text-xs transition flex flex-col space-y-1.5 ' + (activeOp === op && viewMode === 'single' ? 'bg-[#21262D]' : 'hover:bg-[#161B22]/50')}
              >
                <div className="flex items-center space-x-2">
                  <span className={'px-1.5 py-0.5 rounded text-[10px] font-bold ' + (
                    op.method === 'GET' ? 'bg-blue-500/20 text-blue-400' :
                    op.method === 'POST' ? 'bg-emerald-500/20 text-emerald-400' :
                    op.method === 'PUT' ? 'bg-amber-500/20 text-amber-400' :
                    'bg-rose-500/20 text-rose-400'
                  )}>
                    {op.method}
                  </span>
                  <span className="font-mono text-gray-300 truncate flex-1">{op.path}</span>
                </div>
                {op.market && <span className="text-[10px] text-indigo-300 font-semibold truncate">{op.market} • {op.apiTitle}</span>}
                {op.summary && <span className="text-gray-400 text-[10px] truncate">{op.summary}</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 bg-[#0D1117]/40 h-full">
          {viewMode === 'batch' ? (
            <div className="space-y-4">
              {/* Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#161B22] border border-[#30363D] rounded-xl p-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-white">
                    Executed {batchProgress.completed} / {batchProgress.total || batchResults.length}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[11px]">2xx: {okCount}</span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[11px]">4xx/5xx: {httpErrCount}</span>
                  <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-[11px]">Net/Timeout: {netErrCount}</span>
                  {batchSummary?.totalDurationMs !== undefined && (
                    <span className="text-gray-400 font-mono text-[11px]">{(batchSummary.totalDurationMs / 1000).toFixed(2)}s</span>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleCopyAllResponses}
                    disabled={batchResults.length === 0}
                    className="flex items-center space-x-1 px-2.5 py-1 bg-[#21262D] hover:bg-[#30363D] disabled:opacity-40 text-xs text-gray-200 rounded border border-[#30363D]"
                  >
                    {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedAll ? 'Copied All' : 'Copy All JSON'}</span>
                  </button>
                  <button
                    onClick={handleDownloadResponses}
                    disabled={batchResults.length === 0}
                    className="flex items-center space-x-1 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-xs text-white rounded"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download JSON</span>
                  </button>
                </div>
              </div>

              {/* Progress Bar */}
              {batchProgress.total > 0 && (
                <div className="w-full h-2 bg-[#161B22] rounded-full overflow-hidden border border-[#30363D]">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-150"
                    style={{ width: Math.min(100, Math.round((batchProgress.completed / batchProgress.total) * 100)) + '%' }}
                  />
                </div>
              )}

              {/* Results Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-1 text-[11px]">
                  {([
                    { id: 'all', label: 'All (' + batchResults.length + ')' },
                    { id: '2xx', label: '2xx OK (' + okCount + ')' },
                    { id: 'http-error', label: '4xx/5xx (' + httpErrCount + ')' },
                    { id: 'network', label: 'Network (' + netErrCount + ')' },
                  ] as const).map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setBatchStatusFilter(tab.id)}
                      className={'px-2.5 py-1 rounded font-medium ' + (
                        batchStatusFilter === tab.id ? 'bg-indigo-600 text-white' : 'bg-[#161B22] text-gray-400 hover:text-white border border-[#30363D]'
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="Search responses, paths, status..."
                  value={batchResultSearch}
                  onChange={(e) => setBatchResultSearch(e.target.value)}
                  className="bg-[#161B22] border border-[#30363D] rounded px-2.5 py-1 text-xs text-gray-200 outline-none w-56"
                />
              </div>

              {/* Output List */}
              {filteredBatchResults.length === 0 ? (
                <div className="text-center py-12 text-xs text-gray-500">
                  {batchRunning ? 'Executing endpoints and streaming responses...' : 'Click "Call All Endpoints" above to run all endpoints and stream every response here.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredBatchResults.slice(0, visibleLimit).map((r, i) => {
                    const idx = r.index ?? i;
                    const isExpanded = !!expandedIndices[idx];
                    const isOk = r.status >= 200 && r.status < 400;
                    const isHttpErr = r.status >= 400;
                    return (
                      <div key={r.id + '-' + idx} className="bg-[#161B22] border border-[#30363D] rounded-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setExpandedIndices(prev => ({ ...prev, [idx]: !prev[idx] }))}
                          className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#21262D]/50 text-xs"
                        >
                          <div className="flex items-center space-x-2 min-w-0 flex-1">
                            {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-gray-400 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />}
                            <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono text-[10px] font-bold shrink-0">
                              {r.method}
                            </span>
                            <span className="font-mono text-gray-200 truncate">{r.path}</span>
                            {r.apiTitle && <span className="text-[10px] text-gray-500 truncate hidden sm:inline">• {r.apiTitle}</span>}
                          </div>
                          <div className="flex items-center space-x-2 shrink-0">
                            <span className="text-[10px] font-mono text-gray-500">{r.durationMs}ms</span>
                            <span className={'px-2 py-0.5 rounded font-mono text-[10px] font-bold ' + (
                              isOk ? 'bg-emerald-500/20 text-emerald-300' :
                              isHttpErr ? 'bg-amber-500/20 text-amber-300' :
                              'bg-rose-500/20 text-rose-300'
                            )}>
                              {r.status ? r.status + ' ' + (r.statusText || '') : (r.statusText || 'NET_ERR')}
                            </span>
                          </div>
                        </button>
                        {isExpanded && (
                          <div className="px-3 pb-3 pt-1 border-t border-[#30363D]/60 space-y-2 bg-[#0D1117]">
                            <div className="text-[10px] font-mono text-indigo-300 break-all">
                              {r.resolvedUrl}
                            </div>
                            <pre className="text-[11px] font-mono text-gray-300 max-h-56 overflow-auto whitespace-pre-wrap bg-[#161B22] p-2.5 rounded border border-[#30363D]">
                              {typeof r.data === 'string' ? r.data : JSON.stringify(r.data ?? r, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {filteredBatchResults.length > visibleLimit && (
                    <button
                      type="button"
                      onClick={() => setVisibleLimit(prev => prev + 200)}
                      className="w-full py-2 bg-[#21262D] hover:bg-[#30363D] text-xs font-semibold text-indigo-300 rounded-lg border border-[#30363D]"
                    >
                      Show More Responses ({filteredBatchResults.length - visibleLimit} remaining)
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : activeOp ? (
            <GeneratedApiEndpointTester
              key={activeOp.method + ':' + activeOp.path}
              specTitle={activeOp.apiTitle || 'Consolidated Sovereign Workbench'}
              baseUrl={activeOp.servers?.[0]?.url || 'http://localhost:3000'}
              path={activeOp.path}
              method={activeOp.method}
              summary={activeOp.summary}
              parameters={activeOp.parameters}
              defaultBody={activeDefaultBody}
              onExecute={handleExecute}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 space-y-2">
              <Compass className="w-8 h-8 text-gray-600 animate-pulse" />
              <p className="text-xs">Select an endpoint to execute live API test requests against the database.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
`;
}

function generateXsdViewerComponentCode(): string {
  return `import React, { useState } from 'react';
import { FileCode, ChevronRight, ChevronDown, Copy, Check, Sparkles } from 'lucide-react';

export interface XsdTypeNode {
  name: string;
  documentation?: string;
  elements?: Array<{ name: string; type?: string; documentation?: string; minOccurs?: any; maxOccurs?: any }>;
  attributes?: Array<{ name: string; type?: string; documentation?: string }>;
}

export interface GeneratedXsdViewerProps {
  schemaName: string;
  targetNamespace?: string;
  complexTypes: XsdTypeNode[];
}

export const GeneratedXsdViewer: React.FC<GeneratedXsdViewerProps> = ({
  schemaName,
  targetNamespace,
  complexTypes,
}) => {
  const [selectedType, setSelectedType] = useState<XsdTypeNode | null>(complexTypes[0] || null);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const filtered = complexTypes.filter(ct =>
    ct.name.toLowerCase().includes(search.toLowerCase()) ||
    (ct.documentation && ct.documentation.toLowerCase().includes(search.toLowerCase()))
  );

  const generateSampleXml = (node: XsdTypeNode): string => {
    const attrs = (node.attributes || []).map(a => \` \${a.name}="sample_\${a.type || 'string'}"\`).join('');
    if (!node.elements || node.elements.length === 0) {
      return \`<\${node.name}\${attrs}>SampleValue</\${node.name}>\`;
    }
    const children = node.elements.map(el => \`  <\${el.name}>\${el.type || 'string_value'}</\${el.name}>\`).join('\\n');
    return \`<\${node.name}\${attrs}>\\n\${children}\\n</\${node.name}>\`;
  };

  const copyXml = () => {
    if (!selectedType) return;
    navigator.clipboard.writeText(generateSampleXml(selectedType));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-5 text-white space-y-4">
      <div className="flex items-center justify-between border-b border-[#30363D] pb-3">
        <div>
          <h3 className="font-semibold text-base flex items-center space-x-2">
            <FileCode className="w-5 h-5 text-purple-400" />
            <span>{schemaName}</span>
          </h3>
          {targetNamespace && <p className="text-xs text-gray-400">Namespace: {targetNamespace}</p>}
        </div>
        <span className="text-xs px-2.5 py-1 bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded-full font-mono">
          {complexTypes.length} Types
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Left List */}
        <div className="space-y-2">
          <input
            type="text"
            placeholder="Filter types..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-[#0D1117] border border-[#30363D] rounded px-3 py-1.5 text-xs text-gray-200 outline-none"
          />
          <div className="max-h-96 overflow-y-auto space-y-1 pr-1">
            {filtered.map(ct => (
              <button
                key={ct.name}
                onClick={() => setSelectedType(ct)}
                className={\`w-full text-left px-2.5 py-1.5 rounded text-xs truncate transition \${
                  selectedType?.name === ct.name
                    ? 'bg-purple-600/30 text-purple-200 border border-purple-500/50'
                    : 'text-gray-300 hover:bg-[#21262D]'
                }\`}
              >
                {ct.name}
              </button>
            ))}
          </div>
        </div>

        {/* Right Details */}
        <div className="md:col-span-2 bg-[#0D1117] border border-[#30363D] rounded-lg p-4 space-y-3">
          {selectedType ? (
            <>
              <div className="flex items-center justify-between border-b border-[#30363D] pb-2">
                <div>
                  <h4 className="font-mono text-sm text-purple-300 font-semibold">{selectedType.name}</h4>
                  {selectedType.documentation && (
                    <p className="text-xs text-gray-400 mt-1">{selectedType.documentation}</p>
                  )}
                </div>
                <button
                  onClick={copyXml}
                  className="flex items-center space-x-1 px-2 py-1 bg-[#21262D] hover:bg-[#30363D] text-xs text-gray-300 rounded border border-[#30363D]"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Copy XML</span>
                </button>
              </div>

              {/* Elements Table */}
              <div>
                <h5 className="text-xs font-semibold text-gray-300 mb-1.5">Child Elements ({selectedType.elements?.length || 0})</h5>
                <div className="max-h-48 overflow-y-auto border border-[#30363D] rounded divide-y divide-[#30363D]">
                  {(selectedType.elements || []).map(el => (
                    <div key={el.name} className="p-2 text-xs flex items-center justify-between">
                      <span className="font-mono text-emerald-400 font-medium">{el.name}</span>
                      <span className="text-gray-400 font-mono text-[11px]">{el.type || 'string'}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Generated XML Preview */}
              <div>
                <h5 className="text-xs font-semibold text-gray-300 mb-1 flex items-center space-x-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Synthesized Sample XML</span>
                </h5>
                <pre className="bg-[#161B22] p-3 rounded text-[11px] font-mono text-amber-300 max-h-40 overflow-auto border border-[#30363D]">
                  {generateSampleXml(selectedType)}
                </pre>
              </div>
            </>
          ) : (
            <p className="text-xs text-gray-500">Select a type on the left to inspect.</p>
          )}
        </div>
      </div>
    </div>
  );
};
`;
}

export function buildOpenApi310Document(catalog: WorkbenchCatalog) {
  const paths: Record<string, any> = {};
  const schemas: Record<string, any> = {};
  const componentHeaders: Record<string, any> = {};
  const componentHeaderParams: Record<string, any> = {};
  const servers: Array<{ url: string; description?: string }> = [];
  const serverUrls = new Set<string>();
  const usedOperationIds = new Set<string>();
  const allCitiResponses: CitiResponseRecord[] = [];
  const specsIndex: Array<Record<string, any>> = [];

  const defaultServers = [
    { url: 'https://sandbox.api.citibank.com', description: 'Citibank Sandbox API' },
    { url: 'https://api.kroger.com', description: 'Kroger Production API' },
    { url: 'https://api.moderntreasury.com', description: 'Modern Treasury API' },
    { url: 'http://localhost:3000', description: 'Local Sovereign OS API Gateway' }
  ];
  for (const ds of defaultServers) {
    if (!serverUrls.has(ds.url)) {
      serverUrls.add(ds.url);
      servers.push(ds);
    }
  }

  // 1. Aggregate ALL raw schemas + XSD definitions across ALL specs without silent overwrites
  const schemaSerialized = new Map<string, string>();
  const specSchemaRenames = new Map<string, Record<string, string>>();

  for (const spec of catalog.specs || []) {
    const specPrefix = spec.id.replace(/[^a-zA-Z0-9_-]/g, '_');
    const renameMap: Record<string, string> = {};

    specsIndex.push({
      id: spec.id,
      fileName: spec.fileName,
      format: spec.format,
      title: spec.title,
      version: spec.version,
      endpointCount: spec.endpoints?.length || 0,
      schemasCount: spec.schemasCount || 0,
      headersCount: spec.parsedHeaders?.length || 0,
      serversCount: spec.servers?.length || 0,
      tags: spec.tags || [],
    });

    if (spec.rawSchemas && typeof spec.rawSchemas === 'object') {
      for (const [sName, sObj] of Object.entries(spec.rawSchemas)) {
        if (!sObj || typeof sObj !== 'object') continue;
        const sanitized = JSON.parse(JSON.stringify(sObj).replace(/#\/definitions\//g, '#/components/schemas/'));
        const serialized = JSON.stringify(sanitized);
        if (!schemas[sName]) {
          schemas[sName] = sanitized;
          schemaSerialized.set(sName, serialized);
        } else if (schemaSerialized.get(sName) !== serialized) {
          let qualified = `${specPrefix}_${sName}`.replace(/[^a-zA-Z0-9_.-]/g, '_');
          if (schemas[qualified] && schemaSerialized.get(qualified) !== serialized) {
            qualified = `${qualified}_${Object.keys(schemas).length}`;
          }
          schemas[qualified] = sanitized;
          schemaSerialized.set(qualified, serialized);
          renameMap[sName] = qualified;
        }
      }
      if (Object.keys(renameMap).length > 0) {
        specSchemaRenames.set(spec.id, renameMap);
        for (const qName of Object.values(renameMap)) {
          schemas[qName] = sanitizeRefPointers(schemas[qName], renameMap);
        }
      }
    }

    // Export XSD complex & simple types into OpenAPI components.schemas
    if (spec.xsdDetails) {
      for (const ct of spec.xsdDetails.complexTypes || []) {
        const xsdKey = `XSD_${specPrefix}_${ct.name}`.replace(/[^a-zA-Z0-9_.-]/g, '_');
        if (!schemas[xsdKey]) {
          const props: Record<string, any> = {};
          for (const el of ct.elements || []) {
            props[el.name] = { type: 'string', description: `${el.documentation || ''} (${el.type || 'string'})`.trim() };
          }
          for (const attr of ct.attributes || []) {
            props[`@${attr.name}`] = { type: 'string', description: attr.documentation || attr.type || 'XML Attribute' };
          }
          schemas[xsdKey] = {
            type: 'object',
            description: ct.documentation || `XSD ComplexType from ${spec.fileName}`,
            'x-xsd-namespace': spec.xsdDetails.targetNamespace,
            'x-xsd-source': spec.fileName,
            properties: props,
          };
        }
      }
      for (const st of spec.xsdDetails.simpleTypes || []) {
        const xsdKey = `XSD_${specPrefix}_${st.name}`.replace(/[^a-zA-Z0-9_.-]/g, '_');
        if (!schemas[xsdKey]) {
          schemas[xsdKey] = {
            type: 'string',
            description: st.documentation || `XSD SimpleType from ${spec.fileName}`,
            ...(st.enumerations?.length ? { enum: st.enumerations } : {}),
            ...(st.pattern ? { pattern: st.pattern } : {}),
            'x-xsd-source': spec.fileName,
          };
        }
      }
    }

    if (spec.citiCatalog?.exampleResponses?.length) {
      allCitiResponses.push(...spec.citiCatalog.exampleResponses);
    }
  }

  // Export ALL aggregated HTTP Headers as components.headers and reusable header parameters
  const aggregatedHeaders = catalog.parsedHeaders || aggregateCatalogHeaders(catalog.specs || []);
  for (const h of aggregatedHeaders) {
    const cleanHeaderId = h.name.replace(/[^a-zA-Z0-9_.-]/g, '_');
    componentHeaders[h.name] = {
      description: h.descriptions[0] || `HTTP Header (${h.endpointCount} endpoints)`,
      required: h.requiredInCount > 0,
      schema: { type: 'string' },
      ...(h.sampleValues[0] !== undefined ? { example: h.sampleValues[0] } : {}),
      'x-env-key': h.envKey,
      'x-markets': h.markets,
    };
    componentHeaderParams[`Header_${cleanHeaderId}`] = {
      name: h.name,
      in: 'header',
      required: h.requiredInCount > 0,
      description: h.descriptions[0] || `Parsed HTTP header (${h.envKey})`,
      schema: { type: 'string' },
      ...(h.sampleValues[0] !== undefined ? { example: h.sampleValues[0] } : {}),
      'x-env-key': h.envKey,
    };
  }

  // 2. Aggregate paths and endpoints across ALL specs with zero drops
  for (const spec of catalog.specs || []) {
    const specPrefix = spec.id.replace(/[^a-zA-Z0-9_-]/g, '_');
    const renameMap = specSchemaRenames.get(spec.id);

    for (const srv of spec.servers || []) {
      if (srv.url && !serverUrls.has(srv.url)) {
        serverUrls.add(srv.url);
        servers.push({ url: srv.url, description: srv.description || `${spec.title} Server` });
      }
    }

    for (const ep of spec.endpoints || []) {
      const originalPath = ep.path.trim();
      let rawPath = originalPath;
      if (rawPath.includes('?')) {
        rawPath = rawPath.split('?')[0];
      }
      // Convert Postman {{var}} and Express :param to OpenAPI {param}
      rawPath = rawPath.replace(/\{\{([^}]+)\}\}/g, '{$1}').replace(/:([a-zA-Z0-9_-]+)/g, '{$1}');
      if (!rawPath.startsWith('/')) {
        rawPath = '/' + rawPath;
      }

      const method = (ep.method || 'GET').toLowerCase();

      // Disambiguate colliding paths across specs/markets/APIs so NO endpoint is ever overwritten
      let operationServerUrl = ep.baseUrl;
      if (ep.baseUrl) {
        let basePathname = '';
        try {
          const parsedUrl = new URL(ep.baseUrl.replace(/\{[^}]+\}/g, 'param'));
          basePathname = parsedUrl.pathname.replace(/\/$/, '');
          if (basePathname && basePathname !== '/' && (paths[rawPath]?.[method] || rawPath === '/' || rawPath === '/preprocess' || rawPath.startsWith('/payees/'))) {
            const combined = basePathname + (rawPath === '/' ? '' : rawPath);
            rawPath = combined.startsWith('/') ? combined : '/' + combined;
            operationServerUrl = parsedUrl.origin;
          }
        } catch {
          // Handle relative baseUrls like '/api/identity/auth/v1'
          if (ep.baseUrl.startsWith('/')) {
            basePathname = ep.baseUrl.replace(/\/$/, '');
            if (paths[rawPath]?.[method]) {
              rawPath = `${basePathname}${rawPath === '/' ? '' : rawPath}`;
            }
          }
        }
      }

      if (paths[rawPath]?.[method]) {
        if (ep.marketCountryCode && ep.businessCode) {
          rawPath = `/${ep.marketCountryCode}/${ep.businessCode}${rawPath === '/' ? '' : rawPath}`;
        } else if (ep.marketCountryCode) {
          rawPath = `/${ep.marketCountryCode}${rawPath === '/' ? '' : rawPath}`;
        }
      }

      if (paths[rawPath]?.[method] && (ep.apiId || ep.apiName)) {
        const apiSlug = String(ep.apiName || ep.apiId).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        if (apiSlug) {
          rawPath = `/${apiSlug}${rawPath === '/' ? '' : rawPath}`;
        }
      }

      if (paths[rawPath]?.[method]) {
        rawPath = `/specs/${specPrefix}${rawPath === '/' ? '' : rawPath}`;
      }

      if (paths[rawPath]?.[method]) {
        let disambigIdx = 2;
        while (paths[`${rawPath}/v${disambigIdx}`]?.[method]) {
          disambigIdx++;
        }
        rawPath = `${rawPath}/v${disambigIdx}`;
      }

      const pathPlaceholders: string[] = [];
      const placeholderRegex = /\{([^}]+)\}/g;
      let match: RegExpExecArray | null;
      while ((match = placeholderRegex.exec(rawPath)) !== null) {
        pathPlaceholders.push(match[1]);
      }

      if (!paths[rawPath]) {
        paths[rawPath] = {};
      }

      const parameters: any[] = [];
      const matchedPlaceholders = new Set<string>();

      for (const param of ep.parameters || []) {
        let pIn = param.in || 'query';
        let pName = param.name;

        if (pIn === 'path') {
          if (pathPlaceholders.includes(pName)) {
            matchedPlaceholders.add(pName);
          } else {
            const looseMatch = pathPlaceholders.find(
              ph => ph.toLowerCase().replace(/[^a-z0-9]/g, '') === pName.toLowerCase().replace(/[^a-z0-9]/g, '')
            );
            if (looseMatch) {
              pName = looseMatch;
              matchedPlaceholders.add(looseMatch);
            } else if (pathPlaceholders.length === 1 && matchedPlaceholders.size === 0) {
              pName = pathPlaceholders[0];
              matchedPlaceholders.add(pName);
            } else {
              pIn = 'query';
            }
          }
        }

        parameters.push({
          name: pName,
          in: pIn,
          required: pIn === 'path' ? true : (param.required ?? false),
          description: param.description || '',
          ...(param.example !== undefined ? { example: param.example } : {}),
          schema: param.schema ? sanitizeRefPointers(param.schema, renameMap) : { type: param.type || 'string' }
        });
      }

      for (const ph of pathPlaceholders) {
        if (!matchedPlaceholders.has(ph)) {
          parameters.unshift({
            name: ph,
            in: 'path',
            required: true,
            description: `Unique identifier for ${ph}`,
            schema: { type: 'string' }
          });
          matchedPlaceholders.add(ph);
        }
      }

      const responses: Record<string, any> = {};
      if (ep.responses && ep.responses.length > 0) {
        for (const resp of ep.responses) {
          responses[String(resp.status || '200')] = {
            description: resp.description || 'Response details',
            content: {
              'application/json': {
                schema: resp.schema ? sanitizeRefPointers(resp.schema, renameMap) : { type: 'object' },
                ...(resp.example !== undefined ? { example: resp.example } : {}),
              }
            }
          };
        }
      } else {
        responses['200'] = {
          description: 'Successful operation',
          content: {
            'application/json': {
              schema: { type: 'object' }
            }
          }
        };
      }

      let baseOpId = ep.operationId || `${method}_${rawPath.replace(/[^a-zA-Z0-9]/g, '_')}`;
      baseOpId = baseOpId.replace(/[^a-zA-Z0-9_]/g, '_').replace(/^_+|_+$/g, '');
      if (!baseOpId) baseOpId = `${method}_op`;

      let uniqueOpId = baseOpId;
      let counter = 1;
      while (usedOperationIds.has(uniqueOpId)) {
        counter++;
        uniqueOpId = `${baseOpId}_${counter}`;
      }
      usedOperationIds.add(uniqueOpId);

      const operationObj: any = {
        summary: ep.summary || ep.operationId || `${ep.method} ${rawPath}`,
        description: ep.description || `${spec.title} - ${ep.summary || rawPath}`,
        operationId: uniqueOpId,
        tags: ep.tags && ep.tags.length > 0 ? ep.tags : [spec.title || 'General'],
        parameters: parameters.length > 0 ? parameters : undefined,
        responses,
        ...(originalPath !== rawPath ? { 'x-original-path': originalPath } : {}),
        'x-spec-file': spec.fileName,
        'x-spec-title': spec.title,
        ...(operationServerUrl ? { servers: [{ url: operationServerUrl }] } : {}),
        ...(ep.market ? { 'x-market': ep.market } : {}),
        ...(ep.apiTitle ? { 'x-api-title': ep.apiTitle } : {}),
      };

      if (ep.requestBody) {
        operationObj.requestBody = {
          description: ep.requestBody.description || 'Request payload',
          required: ep.requestBody.required ?? true,
          content: {
            'application/json': {
              schema: ep.requestBody.schema ? sanitizeRefPointers(ep.requestBody.schema, renameMap) : { type: 'object' },
              ...(ep.requestBody.samplePayload !== undefined ? { example: ep.requestBody.samplePayload } : {}),
            }
          }
        };
      }

      paths[rawPath][method] = operationObj;
    }
  }

  // 3. Ensure base standard schemas exist
  if (!schemas['Error']) {
    schemas['Error'] = {
      type: 'object',
      required: ['message'],
      properties: {
        message: {
          type: 'string',
          description: 'A human readable error message'
        },
        code: {
          type: 'string',
          description: 'Error identifier code'
        }
      }
    };
  }

  const citiSpec = (catalog.specs || []).find(s => s.citiCatalog);

  // 4. Consolidated OpenAPI 3.1.0 Document
  const docObj: any = {
    openapi: '3.1.0',
    info: {
      version: '1.0.0',
      title: 'Automated Multi-Spec API & XSD Documentation Workbench Catalog',
      description: `Unified sovereign financial, banking, retail, and AI cloud platform catalog combining ${catalog.specs?.length || 0} specifications, ${catalog.totalEndpoints || 0} endpoints, ${aggregatedHeaders.length} HTTP headers, and ${allCitiResponses.length} Citi response payloads.`
    },
    servers,
    paths,
    components: {
      schemas,
      headers: componentHeaders,
      parameters: componentHeaderParams,
      securitySchemes: {
        ApiKey: {
          type: 'apiKey',
          in: 'header',
          name: 'X-Api-Key'
        },
        OAuth2: {
          type: 'oauth2',
          description: 'OAuth 2.0 Authorization Code Grant',
          flows: {
            authorizationCode: {
              authorizationUrl: 'https://api.kroger.com/v1/connect/oauth2/authorize',
              tokenUrl: 'https://api.kroger.com/v1/connect/oauth2/token',
              scopes: {
                'cart.basic:write': 'Grants write access to cart',
                'profile:read': 'Read customer profile'
              }
            }
          }
        }
      }
    },
    'x-workbench-headers': aggregatedHeaders,
    ...(citiSpec?.citiCatalog?.markets ? { 'x-citi-markets': citiSpec.citiCatalog.markets } : {}),
    ...(allCitiResponses.length > 0 ? { 'x-citi-responses': allCitiResponses } : {}),
    'x-workbench-specs-index': specsIndex,
    security: [
      { ApiKey: [] },
      { OAuth2: ['cart.basic:write'] }
    ]
  };

  // Traverse and ensure every referenced schema exists in schemas
  resolveAllMissingRefs(docObj, schemas);

  return docObj;
}

function sanitizeRefPointers(obj: any, renameMap?: Record<string, string>): any {
  if (!obj) return obj;
  if (typeof obj === 'string') {
    const replaced = obj.replace(/#\/definitions\//g, '#/components/schemas/');
    if (renameMap) {
      const m = replaced.match(/^#\/components\/schemas\/(.+)$/);
      if (m && renameMap[m[1]]) return `#/components/schemas/${renameMap[m[1]]}`;
    }
    return replaced;
  }
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeRefPointers(item, renameMap));
  }
  if (typeof obj === 'object') {
    const res: any = {};
    for (const [k, v] of Object.entries(obj)) {
      if (k === '$ref' && typeof v === 'string') {
        const replaced = v.replace(/#\/definitions\//g, '#/components/schemas/');
        const m = replaced.match(/^#\/components\/schemas\/(.+)$/);
        if (renameMap && m && renameMap[m[1]]) {
          res[k] = `#/components/schemas/${renameMap[m[1]]}`;
        } else {
          res[k] = replaced;
        }
      } else {
        res[k] = sanitizeRefPointers(v, renameMap);
      }
    }
    return res;
  }
  return obj;
}

function resolveAllMissingRefs(root: any, schemas: Record<string, any>) {
  const referenced = new Set<string>();

  function scan(val: any) {
    if (!val || typeof val !== 'object') return;
    if (Array.isArray(val)) {
      for (const item of val) scan(item);
      return;
    }
    for (const [k, v] of Object.entries(val)) {
      if (k === '$ref' && typeof v === 'string') {
        const match = v.match(/#\/components\/schemas\/(.+)$/);
        if (match && match[1]) {
          referenced.add(match[1]);
        }
      } else {
        scan(v);
      }
    }
  }

  scan(root);

  // Auto-stub any missing schema in components.schemas
  for (const refName of referenced) {
    if (!schemas[refName]) {
      schemas[refName] = {
        type: 'object',
        title: refName,
        description: `Auto-resolved schema definition for ${refName}`,
        properties: {
          id: { type: 'string', description: 'Unique identifier' },
          status: { type: 'string', description: 'Execution status' },
          message: { type: 'string', description: 'Response or error details' },
          data: { type: 'object', description: 'Payload payload content' }
        }
      };
    }
  }
}

export function generatePostmanCollectionFromOpenApi(openApiDoc: any) {
  const collection = {
    info: {
      name: openApiDoc.info?.title || "Enterprise Sovereign Mock Collection",
      description: openApiDoc.info?.description || "Auto-generated Postman Collection with Pre-Request & Test Scripts for Live Database Mocking",
      schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
    },
    variable: [
      { key: "baseUrl", value: "http://localhost:3000", type: "string" },
      { key: "apiKey", value: "dev-key-12345", type: "string" },
      { key: "bearerToken", value: "mock-bearer-token-live-db", type: "string" }
    ],
    item: [] as any[]
  };

  const tagFolders: Record<string, any[]> = {};

  for (const [pathKey, pathObj] of Object.entries<any>(openApiDoc.paths || {})) {
    for (const [method, operation] of Object.entries<any>(pathObj)) {
      if (!operation || typeof operation !== 'object') continue;

      const tag = operation.tags?.[0] || "General";
      if (!tagFolders[tag]) {
        tagFolders[tag] = [];
      }

      const postmanPath = pathKey.replace(/\{([^}]+)\}/g, ':$1');

      const requestItem = {
        name: operation.summary || operation.operationId || `${method.toUpperCase()} ${pathKey}`,
        request: {
          method: method.toUpperCase(),
          header: [
            { key: "X-Api-Key", value: "{{apiKey}}", type: "text" },
            { key: "Authorization", value: "Bearer {{bearerToken}}", type: "text" },
            { key: "Content-Type", value: "application/json", type: "text" }
          ],
          url: {
            raw: "{{baseUrl}}" + postmanPath,
            host: ["{{baseUrl}}"],
            path: postmanPath.split('/').filter(Boolean),
            query: (operation.parameters || [])
              .filter((p: any) => p.in === 'query')
              .map((p: any) => ({ key: p.name, value: "", description: p.description || "", disabled: false }))
          },
          description: operation.description || operation.summary || ""
        },
        event: [
          {
            listen: "prerequest",
            script: {
              type: "text/javascript",
              exec: [
                "// Sovereign OS Mock Database Pre-request Script",
                "pm.environment.set('baseUrl', pm.environment.get('baseUrl') || 'http://localhost:3000');",
                "pm.request.headers.add({ key: 'uuid', value: 'req-' + Math.random().toString(36).substring(2, 15) });",
                "console.log('Executing request against live DB mock server: ' + pm.request.url.toString());"
              ]
            }
          },
          {
            listen: "test",
            script: {
              type: "text/javascript",
              exec: [
                "// Sovereign OS Mock Database Post-response Test & State Sync Script",
                "pm.test('Response status is successful (2xx/3xx)', function () {",
                "    pm.expect(pm.response.code).to.be.oneOf([200, 201, 202, 204]);",
                "});",
                "try {",
                "    var resJson = pm.response.json();",
                "    if (resJson) {",
                "        if (resJson.id) pm.environment.set('lastId', resJson.id);",
                "        if (resJson.account_id) pm.environment.set('accountId', resJson.account_id);",
                "        if (resJson.transfer_id) pm.environment.set('transferId', resJson.transfer_id);",
                "        if (resJson.access_token) pm.environment.set('bearerToken', resJson.access_token);",
                "    }",
                "} catch (e) {",
                "    // Not JSON or empty body",
                "}"
              ]
            }
          }
        ]
      };

      tagFolders[tag].push(requestItem);
    }
  }

  for (const [folderName, requests] of Object.entries(tagFolders)) {
    collection.item.push({
      name: folderName,
      item: requests
    });
  }

  return collection;
}
