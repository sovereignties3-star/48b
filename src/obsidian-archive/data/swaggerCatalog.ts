import identitySwaggerJson from '../../../openapi/identity-services.swagger.json';

export type ApiSpecId = 'crm' | 'identity';

export interface SwaggerSecurityDef {
  type: string;
  name?: string;
  in?: string;
  description?: string;
  flow?: string;
  authorizationUrl?: string;
  tokenUrl?: string;
  scopes?: Record<string, string>;
}

export interface SwaggerSchemaRef {
  $ref?: string;
  type?: string;
  format?: string;
  description?: string;
  enum?: Array<string | number>;
  default?: unknown;
  readOnly?: boolean;
  required?: string[];
  maxLength?: number;
  minLength?: number;
  uniqueItems?: boolean;
  items?: SwaggerSchemaRef;
  additionalProperties?: SwaggerSchemaRef | boolean;
  properties?: Record<string, SwaggerSchemaRef>;
}

export interface SwaggerParameter {
  name: string;
  in: string;
  description?: string;
  required?: boolean;
  type?: string;
  format?: string;
  enum?: Array<string | number>;
  default?: unknown;
  collectionFormat?: string;
  maxLength?: number;
  items?: SwaggerSchemaRef;
  schema?: SwaggerSchemaRef;
}

export interface SwaggerResponse {
  description: string;
  schema?: SwaggerSchemaRef;
}

export interface SwaggerOperation {
  tags?: string[];
  summary?: string;
  description?: string;
  operationId?: string;
  consumes?: string[];
  produces?: string[];
  parameters?: SwaggerParameter[];
  responses: Record<string, SwaggerResponse>;
  security?: Array<Record<string, string[]>>;
}

export interface SwaggerDocument {
  swagger: string;
  info: {
    version: string;
    title: string;
    description?: string;
    termsOfService?: string;
  };
  host?: string;
  basePath?: string;
  schemes?: string[];
  paths: Record<string, Record<string, SwaggerOperation>>;
  definitions?: Record<string, SwaggerSchemaRef>;
  securityDefinitions?: Record<string, SwaggerSecurityDef>;
  security?: Array<Record<string, string[]>>;
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'OPTIONS' | 'HEAD';

export interface NormalizedEndpoint {
  id: string;
  method: HttpMethod;
  path: string;
  tag: string;
  operationId: string;
  summary?: string;
  consumes: string[];
  produces: string[];
  parameters: SwaggerParameter[];
  responses: Array<{ status: string; description: string; schema?: SwaggerSchemaRef }>;
}

export interface NormalizedSwaggerSpec {
  doc: SwaggerDocument;
  definitions: Record<string, SwaggerSchemaRef>;
  endpoints: NormalizedEndpoint[];
  tags: string[];
  methods: HttpMethod[];
  definitionNames: string[];
  pathCount: number;
  securityDefs: Array<{ key: string } & SwaggerSecurityDef>;
}

export interface ApiCatalogEntry {
  id: ApiSpecId;
  shortLabel: string;
  title: string;
  version: string;
  swaggerVersion: string;
  repoPath: string;
  publicUrl: string;
  downloadFilename: string;
  summary: string;
  endpointCount: number;
  tagCount: number;
  schemaCount: number;
  authSummary?: string;
}

const VALID_METHODS = new Set<string>(['get', 'post', 'put', 'delete', 'patch', 'options', 'head']);
const METHOD_ORDER: HttpMethod[] = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD'];

export function normalizeSwaggerDoc(doc: SwaggerDocument): NormalizedSwaggerSpec {
  const definitions = doc.definitions ?? {};
  const pathEntries = Object.entries(doc.paths ?? {});
  const endpoints: NormalizedEndpoint[] = [];
  const tagSet = new Set<string>();
  const methodSet = new Set<HttpMethod>();

  for (const [path, pathItem] of pathEntries) {
    if (!pathItem || typeof pathItem !== 'object') continue;
    for (const [rawMethod, op] of Object.entries(pathItem)) {
      const lower = rawMethod.toLowerCase();
      if (!VALID_METHODS.has(lower) || !op || typeof op !== 'object') continue;
      const method = rawMethod.toUpperCase() as HttpMethod;
      const tag = op.tags?.[0] ?? 'General';
      methodSet.add(method);
      tagSet.add(tag);

      endpoints.push({
        id: `${method} ${path}`,
        method,
        path,
        tag,
        operationId: op.operationId ?? `${method}_${path}`,
        summary: op.summary,
        consumes: op.consumes ?? [],
        produces: op.produces ?? [],
        parameters: op.parameters ?? [],
        responses: Object.entries(op.responses ?? {}).map(([status, resp]) => ({
          status,
          description: resp?.description ?? '',
          schema: resp?.schema,
        })),
      });
    }
  }

  const securityDefs = Object.entries(doc.securityDefinitions ?? {}).map(([key, def]) => ({
    key,
    ...def,
  }));

  return {
    doc,
    definitions,
    endpoints,
    tags: Array.from(tagSet).sort((a, b) => a.localeCompare(b)),
    methods: METHOD_ORDER.filter((m) => methodSet.has(m)),
    definitionNames: Object.keys(definitions).sort((a, b) => a.localeCompare(b)),
    pathCount: pathEntries.length,
    securityDefs,
  };
}

export const BUNDLED_IDENTITY_SPEC: NormalizedSwaggerSpec = normalizeSwaggerDoc(
  identitySwaggerJson as SwaggerDocument
);

export const API_CATALOG: ApiCatalogEntry[] = [
  {
    id: 'crm',
    shortLabel: 'CRM API',
    title: 'CRM API',
    version: '1.0',
    swaggerVersion: '2.0',
    repoPath: 'openapi/crm-api.swagger.json',
    publicUrl: '/openapi/crm-api.swagger.json',
    downloadFilename: 'crm-api.swagger.json',
    summary:
      'Complete CRM REST contract covering advocacy, committees, memberships, organizations, people, events, preferences, and reporting endpoints with JWT Bearer authentication.',
    endpointCount: 814,
    tagCount: 52,
    schemaCount: 981,
    authSummary: 'Bearer JWT (Authorization header)',
  },
  {
    id: 'identity',
    shortLabel: 'Identity Services API',
    title: 'Identity Services API',
    version: 'v1',
    swaggerVersion: '2.0',
    repoPath: 'openapi/identity-services.swagger.json',
    publicUrl: '/openapi/identity-services.swagger.json',
    downloadFilename: 'identity-services.swagger.json',
    summary:
      'Interactive specification reference indexing every identity path, request parameter, response model, and email template contract supplied in the Swagger 2.0 definition.',
    endpointCount: BUNDLED_IDENTITY_SPEC.endpoints.length,
    tagCount: BUNDLED_IDENTITY_SPEC.tags.length,
    schemaCount: BUNDLED_IDENTITY_SPEC.definitionNames.length,
  },
];

const specCache = new Map<ApiSpecId, NormalizedSwaggerSpec>([
  ['identity', BUNDLED_IDENTITY_SPEC],
]);

export function getCachedSpec(specId: ApiSpecId): NormalizedSwaggerSpec | null {
  return specCache.get(specId) ?? null;
}

export async function loadSwaggerSpec(specId: ApiSpecId): Promise<NormalizedSwaggerSpec> {
  const cached = specCache.get(specId);
  if (cached) return cached;

  const entry = API_CATALOG.find((e) => e.id === specId);
  if (!entry) throw new Error(`Unknown API specification: ${specId}`);

  const response = await fetch(entry.publicUrl, { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`Failed to load ${entry.repoPath} (HTTP ${response.status})`);
  }
  const doc = (await response.json()) as SwaggerDocument;
  const normalized = normalizeSwaggerDoc(doc);
  specCache.set(specId, normalized);
  return normalized;
}

export function extractRefName(ref?: string): string | null {
  if (!ref) return null;
  const prefix = '#/definitions/';
  return ref.startsWith(prefix) ? ref.slice(prefix.length) : ref;
}

export function shortenDefName(name: string): string {
  // Handle .NET generic syntax like Namespace.ListViewRequest`1[[Namespace.Model, asm, ...]]
  const genericMatch = name.match(/([^.`[\]]+)`\d+\[\[([^\],]+)/);
  if (genericMatch) {
    const outer = genericMatch[1];
    const innerFull = genericMatch[2].trim();
    const innerParts = innerFull.split('.');
    const innerShort = innerParts[innerParts.length - 1] ?? innerFull;
    return `${outer}<${innerShort}>`;
  }
  if (name.includes('.') && name.length > 36) {
    const parts = name.split('.');
    return parts[parts.length - 1] ?? name;
  }
  return name;
}

export function describeSchema(schema?: SwaggerSchemaRef): {
  label: string;
  shortLabel: string;
  refName: string | null;
} {
  if (!schema) return { label: 'none', shortLabel: 'none', refName: null };
  if (schema.$ref) {
    const name = extractRefName(schema.$ref) ?? schema.$ref;
    return { label: name, shortLabel: shortenDefName(name), refName: name };
  }
  if (schema.type === 'array' && schema.items) {
    const inner = describeSchema(schema.items);
    return {
      label: `array<${inner.label}>`,
      shortLabel: `array<${inner.shortLabel}>`,
      refName: inner.refName,
    };
  }
  if (schema.type === 'object' && schema.additionalProperties && typeof schema.additionalProperties === 'object') {
    const val = describeSchema(schema.additionalProperties);
    return {
      label: `map<string, ${val.label}>`,
      shortLabel: `map<string, ${val.shortLabel}>`,
      refName: val.refName,
    };
  }
  if (schema.enum && schema.enum.length > 0) {
    const lbl = `enum (${schema.enum.length})`;
    return { label: lbl, shortLabel: lbl, refName: null };
  }
  if (schema.format) {
    const lbl = `${schema.type ?? 'string'} (${schema.format})`;
    return { label: lbl, shortLabel: lbl, refName: null };
  }
  const lbl = schema.type ?? 'object';
  return { label: lbl, shortLabel: lbl, refName: null };
}

export function buildExampleValue(
  definitions: Record<string, SwaggerSchemaRef>,
  schema: SwaggerSchemaRef | undefined,
  depth = 0,
  visited: Set<string> = new Set()
): unknown {
  if (!schema || depth > 2) return {};
  if (schema.$ref) {
    const name = extractRefName(schema.$ref);
    if (!name) return {};
    if (visited.has(name)) return `<circular: ${shortenDefName(name)}>`;
    const target = definitions[name];
    if (!target) return {};
    const nextVisited = new Set(visited);
    nextVisited.add(name);
    return buildExampleValue(definitions, target, depth + 1, nextVisited);
  }
  if (schema.type === 'array') {
    return schema.items ? [buildExampleValue(definitions, schema.items, depth + 1, visited)] : [];
  }
  if (schema.enum && schema.enum.length > 0) return schema.enum[0];
  if (schema.default !== undefined) return schema.default;
  if (schema.type === 'boolean') return true;
  if (schema.type === 'integer' || schema.type === 'number') return 0;
  if (schema.type === 'string') {
    if (schema.format === 'uuid') return '00000000-0000-0000-0000-000000000000';
    if (schema.format === 'date-time') return '2026-12-26T12:00:00Z';
    return 'string';
  }
  if (schema.properties) {
    const obj: Record<string, unknown> = {};
    const entries = Object.entries(schema.properties).slice(0, 40);
    for (const [key, prop] of entries) {
      obj[key] = buildExampleValue(definitions, prop, depth + 1, visited);
    }
    return obj;
  }
  if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
    return { key: buildExampleValue(definitions, schema.additionalProperties, depth + 1, visited) };
  }
  return {};
}
