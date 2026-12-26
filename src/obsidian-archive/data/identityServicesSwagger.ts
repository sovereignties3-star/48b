import swaggerJson from '../../../openapi/identity-services.swagger.json';

export interface SwaggerSchemaRef {
  $ref?: string;
  type?: string;
  format?: string;
  enum?: string[];
  items?: SwaggerSchemaRef;
  additionalProperties?: SwaggerSchemaRef;
  properties?: Record<string, SwaggerSchemaRef>;
}

export interface SwaggerParameter {
  name: string;
  in: string;
  required?: boolean;
  type?: string;
  format?: string;
  schema?: SwaggerSchemaRef;
}

export interface SwaggerResponse {
  description: string;
  schema?: SwaggerSchemaRef;
}

export interface SwaggerOperation {
  tags?: string[];
  operationId: string;
  consumes?: string[];
  produces?: string[];
  parameters?: SwaggerParameter[];
  responses: Record<string, SwaggerResponse>;
}

export interface SwaggerDocument {
  swagger: string;
  info: {
    version: string;
    title: string;
  };
  paths: Record<string, Record<string, SwaggerOperation>>;
  definitions: Record<string, SwaggerSchemaRef>;
}

export interface NormalizedEndpoint {
  id: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  tag: string;
  operationId: string;
  consumes: string[];
  produces: string[];
  parameters: SwaggerParameter[];
  responses: Array<{ status: string; description: string; schema?: SwaggerSchemaRef }>;
}

export const IDENTITY_SERVICES_SWAGGER = swaggerJson as SwaggerDocument;

export const IDENTITY_ENDPOINTS: NormalizedEndpoint[] = Object.entries(
  IDENTITY_SERVICES_SWAGGER.paths
).flatMap(([path, methods]) =>
  Object.entries(methods).map(([method, op]) => ({
    id: `${method.toUpperCase()} ${path}`,
    method: method.toUpperCase() as NormalizedEndpoint['method'],
    path,
    tag: op.tags?.[0] ?? 'General',
    operationId: op.operationId,
    consumes: op.consumes ?? [],
    produces: op.produces ?? [],
    parameters: op.parameters ?? [],
    responses: Object.entries(op.responses).map(([status, resp]) => ({
      status,
      description: resp.description,
      schema: resp.schema,
    })),
  }))
);

export const IDENTITY_TAGS: string[] = Array.from(
  new Set(IDENTITY_ENDPOINTS.map((e) => e.tag))
).sort();

export const IDENTITY_DEFINITION_NAMES: string[] = Object.keys(
  IDENTITY_SERVICES_SWAGGER.definitions
).sort();

export function extractRefName(ref?: string): string | null {
  if (!ref) return null;
  const prefix = '#/definitions/';
  return ref.startsWith(prefix) ? ref.slice(prefix.length) : ref;
}

export function describeSchema(schema?: SwaggerSchemaRef): { label: string; refName: string | null } {
  if (!schema) return { label: 'none', refName: null };
  if (schema.$ref) {
    const name = extractRefName(schema.$ref) ?? schema.$ref;
    return { label: name, refName: name };
  }
  if (schema.type === 'array' && schema.items) {
    const inner = describeSchema(schema.items);
    return { label: `array<${inner.label}>`, refName: inner.refName };
  }
  if (schema.type === 'object' && schema.additionalProperties) {
    const val = describeSchema(schema.additionalProperties);
    return { label: `map<string, ${val.label}>`, refName: val.refName };
  }
  if (schema.enum && schema.enum.length > 0) {
    return { label: `enum (${schema.enum.length})`, refName: null };
  }
  if (schema.format) {
    return { label: `${schema.type ?? 'string'} (${schema.format})`, refName: null };
  }
  return { label: schema.type ?? 'object', refName: null };
}
