import fs from 'fs';
import path from 'path';
import YAML from 'yaml';
import { XMLParser } from 'fast-xml-parser';

export interface ParameterDef {
  name: string;
  in: 'query' | 'header' | 'path' | 'cookie';
  required?: boolean;
  type?: string;
  description?: string;
  example?: any;
  default?: any;
  schema?: any;
}

export interface ResponseDef {
  status: string;
  description?: string;
  schema?: any;
  example?: any;
}

export interface EndpointDef {
  id: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'OPTIONS' | 'HEAD';
  operationId?: string;
  summary?: string;
  description?: string;
  tags: string[];
  parameters: ParameterDef[];
  requestBody?: {
    description?: string;
    required?: boolean;
    contentTypes: string[];
    schema?: any;
    samplePayload?: any;
  };
  responses: ResponseDef[];
  security?: any[];
  baseUrl?: string;
  apiId?: string;
  apiTitle?: string;
  apiName?: string;
  market?: string;
  marketCountryCode?: string;
  businessCode?: string;
  lob?: string;
  category?: string;
  oauthToken?: string[];
  docPath?: string;
}

export interface ServerDef {
  url: string;
  description?: string;
  environment?: 'production' | 'sandbox' | 'mock' | 'custom';
}

export interface XsdElement {
  name: string;
  type?: string;
  documentation?: string;
  minOccurs?: string | number;
  maxOccurs?: string | number;
  ref?: string;
}

export interface XsdComplexType {
  name: string;
  documentation?: string;
  baseType?: string;
  derivationType?: 'extension' | 'restriction';
  elements: XsdElement[];
  attributes: Array<{
    name: string;
    type?: string;
    use?: string;
    documentation?: string;
  }>;
}

export interface XsdSimpleType {
  name: string;
  documentation?: string;
  baseType?: string;
  enumerations?: string[];
  pattern?: string;
}

export interface XsdGroup {
  name: string;
  documentation?: string;
  elements: XsdElement[];
}

export interface XsdAttributeGroup {
  name: string;
  documentation?: string;
  attributes: Array<{
    name: string;
    type?: string;
    use?: string;
    documentation?: string;
  }>;
}

export interface ParsedHeaderSummary {
  name: string;
  envKey: string;
  inLocations: string[];
  requiredInCount: number;
  endpointCount: number;
  sampleValues: string[];
  descriptions: string[];
  markets: string[];
  apis: string[];
}

export interface CitiResponseRecord {
  envKey: string;
  key: string;
  market: string;
  countryCode: string;
  businessCode: string;
  apiId: string;
  apiTitle: string;
  statusCodes: string[];
  value: any;
}

export interface CitiCatalogMarketSummary {
  market: string;
  countryCode: string;
  businessCode: string;
  scopes: string[];
  apiCount: number;
  endpointCount: number;
}

export interface CitiCatalogApiSummary {
  id: string;
  title: string;
  name: string;
  revision: string;
  access?: string;
  market: string;
  marketCountryCode: string;
  businessCode: string;
  lob: string;
  category: string;
  description: string;
  baseUrl: string;
  docPath: string;
  oauthToken: string[];
  endpointCount: number;
  exampleResponseKeys: string[];
  exampleResponses?: Record<string, any>;
}

export interface ParsedSpec {
  id: string;
  fileName: string;
  fileSize: number;
  format: 'openapi_3' | 'swagger_2' | 'citi_catalog' | 'xsd' | 'postman' | 'unknown';
  title: string;
  version: string;
  description: string;
  servers: ServerDef[];
  tags: string[];
  endpoints: EndpointDef[];
  schemasCount: number;
  rawSchemas?: Record<string, any>;
  parsedHeaders?: ParsedHeaderSummary[];
  totalCitiResponses?: number;
  citiCatalog?: {
    envelopesParsed: number;
    markets: CitiCatalogMarketSummary[];
    apis: CitiCatalogApiSummary[];
    exampleResponses?: CitiResponseRecord[];
  };
  xsdDetails?: {
    targetNamespace?: string;
    version?: string;
    complexTypes: XsdComplexType[];
    simpleTypes: XsdSimpleType[];
    elements: XsdElement[];
    groups: XsdGroup[];
    attributeGroups?: XsdAttributeGroup[];
  };
  errors?: string[];
}

export interface WorkbenchCatalog {
  generatedAt: string;
  totalSpecs: number;
  totalEndpoints: number;
  totalXsdTypes: number;
  totalServers: number;
  totalHeaders?: number;
  totalCitiResponses?: number;
  parsedHeaders?: ParsedHeaderSummary[];
  specs: ParsedSpec[];
}

function normalizeHeaderEnvKey(headerName: string, isCitiSpec: boolean): string {
  const clean = headerName.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return `${isCitiSpec ? 'CITI_HEADER' : 'WORKBENCH_HEADER'}_${clean || 'CUSTOM'}`;
}

export function collectHeadersFromEndpoints(endpoints: EndpointDef[], isCitiSpec: boolean): ParsedHeaderSummary[] {
  const headerMap = new Map<string, ParsedHeaderSummary>();
  for (const ep of endpoints || []) {
    for (const p of ep.parameters || []) {
      if (p.in !== 'header' || !p.name) continue;
      const key = p.name.toLowerCase();
      if (!headerMap.has(key)) {
        headerMap.set(key, {
          name: p.name,
          envKey: normalizeHeaderEnvKey(p.name, isCitiSpec),
          inLocations: ['header'],
          requiredInCount: 0,
          endpointCount: 0,
          sampleValues: [],
          descriptions: [],
          markets: [],
          apis: [],
        });
      }
      const entry = headerMap.get(key)!;
      entry.endpointCount++;
      if (p.required) entry.requiredInCount++;
      const sampleCandidate = p.example !== undefined ? p.example : p.default;
      if (sampleCandidate !== undefined && sampleCandidate !== null && String(sampleCandidate).trim() !== '') {
        const strVal = String(sampleCandidate);
        if (!entry.sampleValues.includes(strVal) && entry.sampleValues.length < 10) {
          entry.sampleValues.push(strVal);
        }
      }
      if (p.description && !entry.descriptions.includes(p.description) && entry.descriptions.length < 4) {
        entry.descriptions.push(p.description);
      }
      if (ep.marketCountryCode) {
        const mLabel = `${ep.marketCountryCode.toUpperCase()}/${(ep.businessCode || 'gcb').toUpperCase()}`;
        if (!entry.markets.includes(mLabel)) entry.markets.push(mLabel);
      }
      if (ep.apiTitle && !entry.apis.includes(ep.apiTitle) && entry.apis.length < 15) {
        entry.apis.push(ep.apiTitle);
      }
    }
  }
  return Array.from(headerMap.values()).sort((a, b) => b.endpointCount - a.endpointCount);
}

function rewriteLocalSchemaRefs(node: any, renameMap: Record<string, string>): any {
  if (!node || typeof node !== 'object') return node;
  if (Array.isArray(node)) return node.map(item => rewriteLocalSchemaRefs(item, renameMap));
  const out: any = {};
  for (const [k, v] of Object.entries(node)) {
    if (k === '$ref' && typeof v === 'string') {
      const m = v.match(/^#\/(definitions|components\/schemas)\/(.+)$/);
      if (m && renameMap[m[2]]) {
        out[k] = `#/definitions/${renameMap[m[2]]}`;
      } else {
        out[k] = v;
      }
    } else {
      out[k] = rewriteLocalSchemaRefs(v, renameMap);
    }
  }
  return out;
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  removeNSPrefix: false,
  trimValues: true,
});

/**
 * Parses an OpenAPI 3.x document
 */
function parseOpenApi3(raw: any, fileName: string, fileSize: number): ParsedSpec {
  const title = raw.info?.title || fileName;
  const version = raw.info?.version || '1.0.0';
  const description = raw.info?.description || '';

  const servers: ServerDef[] = (raw.servers || []).map((s: any) => {
    let env: ServerDef['environment'] = 'custom';
    const urlLower = (s.url || '').toLowerCase();
    if (urlLower.includes('sandbox') || urlLower.includes('qa') || urlLower.includes('stage') || urlLower.includes('test') || urlLower.includes('dev')) {
      env = 'sandbox';
    } else if (urlLower.includes('mock') || urlLower.includes('prism')) {
      env = 'mock';
    } else if (urlLower.includes('prod') || urlLower.startsWith('https://api.')) {
      env = 'production';
    }
    return {
      url: s.url,
      description: s.description || (env ? `${env.toUpperCase()} Server` : ''),
      environment: env,
    };
  });

  if (servers.length === 0) {
    servers.push({
      url: 'https://sandbox.api.example.com',
      description: 'Default Sandbox Base URL',
      environment: 'sandbox',
    });
  }

  const tagsSet = new Set<string>();
  const endpoints: EndpointDef[] = [];
  const paths = raw.paths || {};

  for (const [pathKey, pathObj] of Object.entries<any>(paths)) {
    if (!pathObj || typeof pathObj !== 'object') continue;

    const commonParams = Array.isArray(pathObj.parameters) ? pathObj.parameters : [];
    const methods: Array<'get' | 'post' | 'put' | 'delete' | 'patch' | 'options' | 'head'> = [
      'get', 'post', 'put', 'delete', 'patch', 'options', 'head'
    ];

    for (const m of methods) {
      const op = pathObj[m];
      if (!op) continue;

      const opTags = Array.isArray(op.tags) && op.tags.length > 0 ? op.tags : ['General'];
      opTags.forEach((t: string) => tagsSet.add(t));

      const mergedParams = [...commonParams, ...(Array.isArray(op.parameters) ? op.parameters : [])];
      const parsedParams: ParameterDef[] = mergedParams.map((p: any) => ({
        name: p.name || 'param',
        in: p.in || 'query',
        required: !!p.required,
        type: p.schema?.type || (p.type ? String(p.type) : 'string'),
        description: p.description || '',
        example: p.example ?? p.schema?.example ?? p.schema?.default,
        default: p.schema?.default,
        schema: p.schema,
      }));

      // Request body
      let requestBodyDef: EndpointDef['requestBody'] = undefined;
      if (op.requestBody) {
        const content = op.requestBody.content || {};
        const contentTypes = Object.keys(content);
        const firstType = contentTypes[0] || 'application/json';
        const bodySchema = content[firstType]?.schema;
        const samplePayload = content[firstType]?.example || generateMockData(bodySchema);

        requestBodyDef = {
          description: op.requestBody.description,
          required: !!op.requestBody.required,
          contentTypes: contentTypes.length > 0 ? contentTypes : ['application/json'],
          schema: bodySchema,
          samplePayload,
        };
      }

      // Responses
      const responses: ResponseDef[] = [];
      if (op.responses) {
        for (const [status, respObj] of Object.entries<any>(op.responses)) {
          const respContent = respObj?.content || {};
          const firstRespType = Object.keys(respContent)[0];
          const respSchema = firstRespType ? respContent[firstRespType]?.schema : undefined;
          responses.push({
            status,
            description: respObj?.description || '',
            schema: respSchema,
            example: respContent[firstRespType]?.example || generateMockData(respSchema),
          });
        }
      }

      endpoints.push({
        id: `${m.toUpperCase()}_${pathKey.replace(/[^a-zA-Z0-9_]/g, '_')}`,
        path: pathKey,
        method: m.toUpperCase() as any,
        operationId: op.operationId || `${m}_${pathKey}`,
        summary: op.summary || `${m.toUpperCase()} ${pathKey}`,
        description: op.description || '',
        tags: opTags,
        parameters: parsedParams,
        requestBody: requestBodyDef,
        responses,
        security: op.security || raw.security,
      });
    }
  }

  const schemasCount = Object.keys(raw.components?.schemas || {}).length;

  const parsedHeaders = collectHeadersFromEndpoints(endpoints, false);

  return {
    id: fileName.replace(/[^a-zA-Z0-9_-]/g, '_'),
    fileName,
    fileSize,
    format: 'openapi_3',
    title,
    version,
    description,
    servers,
    tags: Array.from(tagsSet),
    endpoints,
    schemasCount,
    rawSchemas: raw.components?.schemas,
    parsedHeaders,
  };
}

/**
 * Parses a Swagger 2.0 document
 */
function parseSwagger2(raw: any, fileName: string, fileSize: number): ParsedSpec {
  const title = raw.info?.title || fileName;
  const version = raw.info?.version || '1.0.0';
  const description = raw.info?.description || '';

  const host = raw.host || '';
  const basePath = raw.basePath || '';
  const schemes = Array.isArray(raw.schemes) && raw.schemes.length > 0 ? raw.schemes : ['https'];
  
  const servers: ServerDef[] = [];
  if (host) {
    schemes.forEach((sch: string) => {
      const fullUrl = `${sch}://${host}${basePath}`;
      servers.push({
        url: fullUrl,
        description: `${sch.toUpperCase()} Server`,
        environment: host.includes('sandbox') ? 'sandbox' : host.includes('mock') ? 'mock' : 'production',
      });
    });
  } else {
    servers.push({
      url: basePath ? basePath : 'https://sandbox.api.example.com',
      description: 'Default Swagger 2.0 Base URL',
      environment: 'sandbox',
    });
  }

  const tagsSet = new Set<string>();
  const endpoints: EndpointDef[] = [];
  const paths = raw.paths || {};

  for (const [pathKey, pathObj] of Object.entries<any>(paths)) {
    if (!pathObj || typeof pathObj !== 'object') continue;

    const commonParams = Array.isArray(pathObj.parameters) ? pathObj.parameters : [];
    const methods: Array<'get' | 'post' | 'put' | 'delete' | 'patch' | 'options' | 'head'> = [
      'get', 'post', 'put', 'delete', 'patch', 'options', 'head'
    ];

    for (const m of methods) {
      const op = pathObj[m];
      if (!op) continue;

      const opTags = Array.isArray(op.tags) && op.tags.length > 0 ? op.tags : ['General'];
      opTags.forEach((t: string) => tagsSet.add(t));

      const mergedParams = [...commonParams, ...(Array.isArray(op.parameters) ? op.parameters : [])];
      const parsedParams: ParameterDef[] = [];
      let bodyParam: any = null;

      for (const p of mergedParams) {
        if (p.in === 'body') {
          bodyParam = p;
        } else {
          parsedParams.push({
            name: p.name || 'param',
            in: p.in || 'query',
            required: !!p.required,
            type: p.type || 'string',
            description: p.description || '',
            example: p['x-example'] ?? p.default,
            default: p.default,
            schema: p.schema,
          });
        }
      }

      let requestBodyDef: EndpointDef['requestBody'] = undefined;
      if (bodyParam) {
        const bodySchema = bodyParam.schema;
        requestBodyDef = {
          description: bodyParam.description,
          required: !!bodyParam.required,
          contentTypes: raw.consumes || ['application/json'],
          schema: bodySchema,
          samplePayload: generateMockData(bodySchema),
        };
      }

      const responses: ResponseDef[] = [];
      if (op.responses) {
        for (const [status, respObj] of Object.entries<any>(op.responses)) {
          const respSchema = respObj?.schema;
          responses.push({
            status,
            description: respObj?.description || '',
            schema: respSchema,
            example: respObj?.examples?.['application/json'] || generateMockData(respSchema),
          });
        }
      }

      endpoints.push({
        id: `${m.toUpperCase()}_${pathKey.replace(/[^a-zA-Z0-9_]/g, '_')}`,
        path: pathKey,
        method: m.toUpperCase() as any,
        operationId: op.operationId || `${m}_${pathKey}`,
        summary: op.summary || `${m.toUpperCase()} ${pathKey}`,
        description: op.description || '',
        tags: opTags,
        parameters: parsedParams,
        requestBody: requestBodyDef,
        responses,
        security: op.security || raw.security,
      });
    }
  }

  const schemasCount = Object.keys(raw.definitions || {}).length;

  const parsedHeaders = collectHeadersFromEndpoints(endpoints, false);

  return {
    id: fileName.replace(/[^a-zA-Z0-9_-]/g, '_'),
    fileName,
    fileSize,
    format: 'swagger_2',
    title,
    version,
    description,
    servers,
    tags: Array.from(tagsSet),
    endpoints,
    schemasCount,
    rawSchemas: raw.definitions,
    parsedHeaders,
  };
}

/**
 * Parses an XSD / XML Schema document
 */
function parseXsd(xmlString: string, fileName: string, fileSize: number): ParsedSpec {
  let parsed: any;
  try {
    parsed = xmlParser.parse(xmlString);
  } catch (err: any) {
    return {
      id: fileName.replace(/[^a-zA-Z0-9_-]/g, '_'),
      fileName,
      fileSize,
      format: 'xsd',
      title: fileName,
      version: '1.0',
      description: 'Failed to parse XML schema: ' + err.message,
      servers: [],
      tags: ['XSD'],
      endpoints: [],
      schemasCount: 0,
      errors: [err.message],
    };
  }

  // Find root schema
  const schemaRootKey = Object.keys(parsed).find(
    k => k.toLowerCase().endsWith(':schema') || k.toLowerCase() === 'schema'
  );
  const schema = schemaRootKey ? parsed[schemaRootKey] : parsed;

  const targetNamespace = schema?.['@_targetNamespace'] || schema?.['@_xmlns'] || 'urn:custom:schema';
  const version = schema?.['@_version'] || '1.0.0';

  // Helper to extract documentation
  const getDoc = (node: any): string => {
    if (!node) return '';
    const annotation = node['xsd:annotation'] || node['xs:annotation'] || node['annotation'];
    if (!annotation) return '';
    const doc = annotation['xsd:documentation'] || annotation['xs:documentation'] || annotation['documentation'];
    if (!doc) return '';
    if (typeof doc === 'string') return doc;
    if (doc['#text']) return doc['#text'];
    return JSON.stringify(doc);
  };

  // Helper to normalize array
  const toArray = (v: any) => {
    if (!v) return [];
    return Array.isArray(v) ? v : [v];
  };

  // Extract Top-Level Elements
  const rawElements = toArray(schema['xsd:element'] || schema['xs:element'] || schema['element']);
  const elements: XsdElement[] = rawElements.map((el: any) => ({
    name: el['@_name'] || el['@_ref'] || 'UnnamedElement',
    type: el['@_type'] || (el['xsd:complexType'] ? 'InlineComplexType' : 'string'),
    documentation: getDoc(el),
    minOccurs: el['@_minOccurs'] ?? 1,
    maxOccurs: el['@_maxOccurs'] ?? 1,
    ref: el['@_ref'],
  }));

  // Extract Complex Types
  const rawComplexTypes = toArray(schema['xsd:complexType'] || schema['xs:complexType'] || schema['complexType']);
  const complexTypes: XsdComplexType[] = rawComplexTypes.map((ct: any) => {
    const name = ct['@_name'] || 'AnonymousComplexType';
    const doc = getDoc(ct);

    let baseType: string | undefined;
    let derivationType: 'extension' | 'restriction' | undefined;
    let seqOrChoiceNode: any = null;

    // Check simpleContent or complexContent
    const contentNode = ct['xsd:complexContent'] || ct['xs:complexContent'] || ct['complexContent'] ||
                        ct['xsd:simpleContent'] || ct['xs:simpleContent'] || ct['simpleContent'];
    if (contentNode) {
      const ext = contentNode['xsd:extension'] || contentNode['xs:extension'] || contentNode['extension'];
      const rest = contentNode['xsd:restriction'] || contentNode['xs:restriction'] || contentNode['restriction'];
      if (ext) {
        baseType = ext['@_base'];
        derivationType = 'extension';
        seqOrChoiceNode = ext['xsd:sequence'] || ext['xs:sequence'] || ext['sequence'] ||
                          ext['xsd:choice'] || ext['xs:choice'] || ext['choice'] ||
                          ext['xsd:all'] || ext['xs:all'] || ext['all'];
      } else if (rest) {
        baseType = rest['@_base'];
        derivationType = 'restriction';
        seqOrChoiceNode = rest['xsd:sequence'] || rest['xs:sequence'] || rest['sequence'];
      }
    } else {
      seqOrChoiceNode = ct['xsd:sequence'] || ct['xs:sequence'] || ct['sequence'] ||
                        ct['xsd:choice'] || ct['xs:choice'] || ct['choice'] ||
                        ct['xsd:all'] || ct['xs:all'] || ct['all'];
    }

    const childElements: XsdElement[] = [];
    if (seqOrChoiceNode) {
      const innerRawEls = toArray(seqOrChoiceNode['xsd:element'] || seqOrChoiceNode['xs:element'] || seqOrChoiceNode['element']);
      for (const el of innerRawEls) {
        childElements.push({
          name: el['@_name'] || el['@_ref'] || 'Element',
          type: el['@_type'] || 'string',
          documentation: getDoc(el),
          minOccurs: el['@_minOccurs'] ?? 1,
          maxOccurs: el['@_maxOccurs'] ?? 1,
          ref: el['@_ref'],
        });
      }
    }

    // Attributes
    const rawAttrs = toArray(ct['xsd:attribute'] || ct['xs:attribute'] || ct['attribute']);
    const attributes = rawAttrs.map((attr: any) => ({
      name: attr['@_name'] || attr['@_ref'] || 'attr',
      type: attr['@_type'] || 'string',
      use: attr['@_use'] || 'optional',
      documentation: getDoc(attr),
    }));

    return {
      name,
      documentation: doc,
      baseType,
      derivationType,
      elements: childElements,
      attributes,
    };
  });

  // Extract Simple Types
  const rawSimpleTypes = toArray(schema['xsd:simpleType'] || schema['xs:simpleType'] || schema['simpleType']);
  const simpleTypes: XsdSimpleType[] = rawSimpleTypes.map((st: any) => {
    const name = st['@_name'] || 'AnonymousSimpleType';
    const doc = getDoc(st);
    const rest = st['xsd:restriction'] || st['xs:restriction'] || st['restriction'];
    const baseType = rest ? rest['@_base'] : 'string';
    
    let enums: string[] | undefined;
    if (rest) {
      const rawEnums = toArray(rest['xsd:enumeration'] || rest['xs:enumeration'] || rest['enumeration']);
      if (rawEnums.length > 0) {
        enums = rawEnums.map((e: any) => e['@_value'] || String(e));
      }
    }

    const pattern = rest?.['xsd:pattern']?.['@_value'] || rest?.['xs:pattern']?.['@_value'];

    return {
      name,
      documentation: doc,
      baseType,
      enumerations: enums,
      pattern,
    };
  });

  // Extract Groups
  const rawGroups = toArray(schema['xsd:group'] || schema['xs:group'] || schema['group']);
  const groups: XsdGroup[] = rawGroups.map((g: any) => {
    const name = g['@_name'] || 'AnonymousGroup';
    const seq = g['xsd:sequence'] || g['xs:sequence'] || g['sequence'] ||
                g['xsd:choice'] || g['xs:choice'] || g['choice'];
    const innerRawEls = seq ? toArray(seq['xsd:element'] || seq['xs:element'] || seq['element']) : [];
    return {
      name,
      documentation: getDoc(g),
      elements: innerRawEls.map((el: any) => ({
        name: el['@_name'] || el['@_ref'] || 'GroupElement',
        type: el['@_type'] || 'string',
        documentation: getDoc(el),
        minOccurs: el['@_minOccurs'] ?? 1,
        maxOccurs: el['@_maxOccurs'] ?? 1,
        ref: el['@_ref'],
      })),
    };
  });

  // Extract Attribute Groups
  const rawAttrGroups = toArray(schema['xsd:attributeGroup'] || schema['xs:attributeGroup'] || schema['attributeGroup']);
  const attributeGroups: XsdAttributeGroup[] = rawAttrGroups.map((ag: any) => {
    const name = ag['@_name'] || 'AnonymousAttributeGroup';
    const rawAttrs = toArray(ag['xsd:attribute'] || ag['xs:attribute'] || ag['attribute']);
    return {
      name,
      documentation: getDoc(ag),
      attributes: rawAttrs.map((attr: any) => ({
        name: attr['@_name'] || attr['@_ref'] || 'attr',
        type: attr['@_type'] || 'string',
        use: attr['@_use'] || 'optional',
        documentation: getDoc(attr),
      })),
    };
  });

  const totalTypes = complexTypes.length + simpleTypes.length + groups.length + elements.length + attributeGroups.length;

  return {
    id: fileName.replace(/[^a-zA-Z0-9_-]/g, '_'),
    fileName,
    fileSize,
    format: 'xsd',
    title: `XML Schema: ${fileName}`,
    version,
    description: `Target Namespace: ${targetNamespace}. Defined ${complexTypes.length} complex types, ${simpleTypes.length} simple types, ${elements.length} global elements, ${groups.length} groups, ${attributeGroups.length} attribute groups.`,
    servers: [],
    tags: ['XSD Schema', 'XML Data Model'],
    endpoints: [],
    schemasCount: totalTypes,
    xsdDetails: {
      targetNamespace,
      version,
      complexTypes,
      simpleTypes,
      elements,
      groups,
      attributeGroups,
    },
  };
}

/**
 * Parses a Postman collection
 */
function parsePostman(raw: any, fileName: string, fileSize: number): ParsedSpec {
  const info = raw.info || {};
  const title = info.name || fileName;
  const description = info.description || 'Postman API Collection';
  const version = '2.1.0';

  const endpoints: EndpointDef[] = [];
  const tagsSet = new Set<string>();
  const servers: ServerDef[] = [];
  const seenServers = new Set<string>();

  const traverse = (items: any[], currentTag: string) => {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (item.item) {
        traverse(item.item, item.name || currentTag);
      } else if (item.request) {
        const req = item.request;
        const tag = currentTag || 'General';
        tagsSet.add(tag);

        const method = (req.method || 'GET').toUpperCase() as any;
        let urlPath = '';
        let serverUrl = '';

        if (typeof req.url === 'string') {
          urlPath = req.url;
        } else if (req.url) {
          const rawUrl = req.url.raw || '';
          const pathSegments = Array.isArray(req.url.path)
            ? '/' + req.url.path.map((s: any) => String(s).replace(/\{\{([^}]+)\}\}/g, '{$1}')).join('/')
            : '';
          urlPath = pathSegments || rawUrl;
          if (req.url.host) {
            serverUrl = (req.url.protocol ? req.url.protocol + '://' : 'https://') +
              (Array.isArray(req.url.host) ? req.url.host.join('.') : req.url.host);
          }
        }
        urlPath = urlPath.replace(/\{\{([^}]+)\}\}/g, '{$1}');
        if (serverUrl && !serverUrl.includes('{{') && !seenServers.has(serverUrl)) {
          seenServers.add(serverUrl);
          servers.push({
            url: serverUrl,
            description: `${title} Base URL`,
            environment: serverUrl.includes('sandbox') ? 'sandbox' : 'production',
          });
        }

        const params: ParameterDef[] = [];
        const headers = Array.isArray(req.header) ? req.header : [];
        for (const h of headers) {
          params.push({
            name: h.key || 'Header',
            in: 'header',
            required: false,
            type: 'string',
            description: h.description || '',
            example: h.value,
          });
        }
        const queryArr = Array.isArray(req.url?.query) ? req.url.query : [];
        for (const q of queryArr) {
          if (q && q.key) {
            params.push({
              name: q.key,
              in: 'query',
              required: false,
              type: 'string',
              description: q.description || '',
              example: q.value,
            });
          }
        }
        const varArr = Array.isArray(req.url?.variable) ? req.url.variable : [];
        for (const v of varArr) {
          if (v && v.key) {
            params.push({
              name: v.key,
              in: 'path',
              required: true,
              type: 'string',
              description: v.description || '',
              example: v.value,
            });
          }
        }

        let requestBodyDef: EndpointDef['requestBody'] = undefined;
        if (req.body && req.body.raw) {
          let parsedBody: any = req.body.raw;
          try {
            parsedBody = JSON.parse(req.body.raw);
          } catch {
            // raw text
          }
          requestBodyDef = {
            description: 'Postman raw payload',
            contentTypes: ['application/json'],
            samplePayload: parsedBody,
          };
        }

        const responses: ResponseDef[] = [];
        if (Array.isArray(item.response) && item.response.length > 0) {
          for (const r of item.response.slice(0, 6)) {
            let exBody: any = r.body;
            if (typeof exBody === 'string') {
              try {
                exBody = JSON.parse(exBody);
              } catch {
                // keep string body
              }
            }
            responses.push({
              status: String(r.code || '200'),
              description: r.name || r.status || 'Postman saved response example',
              example: exBody,
            });
          }
        }
        if (responses.length === 0) {
          responses.push({
            status: '200',
            description: 'Successful Postman execution',
          });
        }

        endpoints.push({
          id: `POSTMAN_${item.name?.replace(/[^a-zA-Z0-9_]/g, '_') || Math.random().toString(36).substring(7)}`,
          path: urlPath || '/',
          method,
          operationId: item.name,
          summary: item.name || `${method} ${urlPath}`,
          description: typeof req.description === 'string' ? req.description : (req.description?.content || ''),
          tags: [tag],
          parameters: params,
          requestBody: requestBodyDef,
          responses,
          ...(serverUrl && !serverUrl.includes('{{') ? { baseUrl: serverUrl } : {}),
        });
      }
    }
  };

  traverse(raw.item, 'Root');

  if (servers.length === 0) {
    servers.push({
      url: 'https://sandbox.api.example.com',
      description: 'Postman Target Environment',
      environment: 'sandbox',
    });
  }

  const parsedHeaders = collectHeadersFromEndpoints(endpoints, false);

  return {
    id: fileName.replace(/[^a-zA-Z0-9_-]/g, '_'),
    fileName,
    fileSize,
    format: 'postman',
    title,
    version,
    description,
    servers,
    tags: Array.from(tagsSet),
    endpoints,
    schemasCount: 0,
    parsedHeaders,
  };
}

/**
 * Generates mock sample data from a schema object
 */
export function generateMockData(schema: any, depth = 0): any {
  if (!schema || depth > 4) return {};

  if (schema.example !== undefined) return schema.example;
  if (schema.default !== undefined) return schema.default;

  const type = schema.type;

  if (type === 'string') {
    if (schema.format === 'date-time') return new Date().toISOString();
    if (schema.format === 'date') return '2026-09-15';
    if (schema.format === 'email') return 'developer@example.com';
    if (schema.format === 'uuid') return 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
    if (schema.enum && schema.enum.length > 0) return schema.enum[0];
    return schema.title ? `${schema.title} sample` : 'sample_string';
  }

  if (type === 'integer' || type === 'number') {
    if (schema.minimum !== undefined) return schema.minimum;
    return 100;
  }

  if (type === 'boolean') {
    return true;
  }

  if (type === 'array') {
    return [generateMockData(schema.items, depth + 1)];
  }

  if (type === 'object' || schema.properties) {
    const obj: Record<string, any> = {};
    const props = schema.properties || {};
    for (const [key, propSchema] of Object.entries<any>(props)) {
      obj[key] = generateMockData(propSchema, depth + 1);
    }
    return obj;
  }

  return {};
}

/**
 * Extracts one or more concatenated JSON objects from text, tolerating boundary
 * brace drift (e.g. `}{` or `} } {` between market envelopes in openapi-1.json).
 */
export function extractJsonDocuments(content: string): any[] {
  const trimmed = content.trim();
  if (!trimmed) return [];

  // Fast path for normal single-document JSON
  try {
    return [JSON.parse(trimmed)];
  } catch {
    // Fall through to multi-document extraction
  }

  const docs: any[] = [];
  // Detect repeated Citi/API catalog envelope boundaries first
  const envelopePattern = /\{\s*"message"\s*:\s*"[^"]*"\s*,\s*"code"\s*:/g;
  const starts: number[] = [];
  let match: RegExpExecArray | null;
  while ((match = envelopePattern.exec(content)) !== null) {
    starts.push(match.index);
  }

  if (starts.length > 0) {
    for (let i = 0; i < starts.length; i++) {
      const start = starts[i];
      const end = i + 1 < starts.length ? starts[i + 1] : content.length;
      const chunk = content.slice(start, end).trim();
      let parsed: any = null;
      for (let trim = 0; trim <= 4 && !parsed; trim++) {
        const candidate = trim === 0 ? chunk : chunk.slice(0, -trim).trim();
        for (let add = 0; add <= 4 && !parsed; add++) {
          try {
            parsed = JSON.parse(candidate + '}'.repeat(add));
          } catch {
            // Try next brace balance adjustment
          }
        }
      }
      if (parsed) docs.push(parsed);
    }
    if (docs.length > 0) return docs;
  }

  // Generic balanced-brace JSON stream scanner fallback
  let idx = 0;
  while (idx < content.length) {
    while (idx < content.length && /\s/.test(content[idx])) idx++;
    if (idx >= content.length) break;
    if (content[idx] !== '{' && content[idx] !== '[') {
      idx++;
      continue;
    }
    let depth = 0;
    let inStr = false;
    let esc = false;
    const start = idx;
    for (; idx < content.length; idx++) {
      const ch = content[idx];
      if (esc) {
        esc = false;
        continue;
      }
      if (ch === '\\' && inStr) {
        esc = true;
        continue;
      }
      if (ch === '"') {
        inStr = !inStr;
        continue;
      }
      if (!inStr) {
        if (ch === '{' || ch === '[') depth++;
        else if (ch === '}' || ch === ']') {
          depth--;
          if (depth === 0) {
            idx++;
            break;
          }
        }
      }
    }
    try {
      docs.push(JSON.parse(content.slice(start, idx)));
    } catch {
      // Skip malformed chunk
    }
  }

  return docs;
}

/**
 * Parses one or more Citibank Developer Portal catalog envelopes
 * (`{ message, code, data: { authorize, apis: [...] } }`) such as openapi-1.json
 */
function parseCitiCatalogEnvelopes(envelopes: any[], fileName: string, fileSize: number): ParsedSpec {
  const marketMap = new Map<string, CitiCatalogMarketSummary>();
  const apisSummary: CitiCatalogApiSummary[] = [];
  const endpoints: EndpointDef[] = [];
  const tagsSet = new Set<string>();
  const servers: ServerDef[] = [];
  const seenServerUrls = new Set<string>();
  const rawSchemas: Record<string, any> = {};
  const rawSchemaSerialized = new Map<string, string>();
  const citiResponsesList: CitiResponseRecord[] = [];
  const seenResponseEnvKeys = new Set<string>();
  const seenEnvelopeFingerprints = new Set<string>();
  const seenEndpointKeys = new Set<string>();

  for (const env of envelopes) {
    const data = env?.data;
    if (!data || !Array.isArray(data.apis)) continue;

    const auth = data.authorize || {};
    const market = String(auth.market || 'Global');
    const countryCode = String(auth.countryCode || 'gl').toLowerCase();
    const businessCode = String(auth.businessCode || 'gcb').toLowerCase();
    const scopes = String(auth.scopes || '')
      .split(/\s+/)
      .map((s: string) => s.trim())
      .filter(Boolean);

    // Deduplicate exact duplicate market envelopes while retaining multi-LOB differences
    const envFingerprint = `${countryCode}:${businessCode}:${data.apis.map((a: any) => a.id || a.name).join(',')}`;
    if (seenEnvelopeFingerprints.has(envFingerprint)) {
      continue;
    }
    seenEnvelopeFingerprints.add(envFingerprint);

    const marketKey = `${countryCode}_${businessCode}`;
    if (!marketMap.has(marketKey)) {
      marketMap.set(marketKey, {
        market,
        countryCode,
        businessCode,
        scopes,
        apiCount: 0,
        endpointCount: 0,
      });
    }
    const marketEntry = marketMap.get(marketKey)!;

    for (const api of data.apis) {
      if (!api || typeof api !== 'object') continue;
      const apiTitle = String(api.title || api.name || 'Citi API');
      const apiName = String(api.name || apiTitle);
      const apiId = String(api.id || `${countryCode}_${apiName}`).replace(/[^a-zA-Z0-9_-]/g, '_');
      const apiMarket = String(api.market || market);
      const apiCountry = String(api.marketCountryCode || countryCode).toLowerCase();
      const lob = String(api.lob || (businessCode === 'ipb' ? 'Citi Private Bank' : 'Retail Bank'));
      const category = String(api.category || 'Banking API');
      const baseUrl = String(api.baseUrl || `https://sandbox.apihub.citi.com/gcb/api`).trim();
      const oauthToken = Array.isArray(api.oauthToken)
        ? api.oauthToken
        : Array.isArray(api.oAuthToken)
          ? api.oAuthToken
          : ['client_credentials'];
      const definitions: Record<string, any> = api.definitions && typeof api.definitions === 'object' ? api.definitions : {};
      const apiExamplesPaths: Record<string, any> = api.apiExamples?.paths || {};
      const exampleResponses: Record<string, any> = api.exampleResponses && typeof api.exampleResponses === 'object' ? api.exampleResponses : {};

      if (baseUrl && !seenServerUrls.has(baseUrl)) {
        seenServerUrls.add(baseUrl);
        servers.push({
          url: baseUrl,
          description: `${apiMarket} • ${lob} • ${apiTitle}`,
          environment: baseUrl.includes('127.0.0.1') || baseUrl.includes('localhost')
            ? 'mock'
            : baseUrl.includes('sandbox')
              ? 'sandbox'
              : 'production',
        });
      }

      // Preserve ALL distinct definitions without cross-API/market silent drops
      const schemaRenameMap: Record<string, string> = {};
      for (const [defName, defSchema] of Object.entries<any>(definitions)) {
        if (!defSchema || typeof defSchema !== 'object') continue;
        const serialized = JSON.stringify(defSchema);
        if (!rawSchemas[defName]) {
          rawSchemas[defName] = defSchema;
          rawSchemaSerialized.set(defName, serialized);
        } else if (rawSchemaSerialized.get(defName) !== serialized) {
          const qualified = `${apiCountry}_${apiId}_${defName}`.replace(/[^a-zA-Z0-9_-]/g, '_');
          rawSchemas[qualified] = defSchema;
          rawSchemaSerialized.set(qualified, serialized);
          schemaRenameMap[defName] = qualified;
        }
      }
      for (const [origName, qualName] of Object.entries(schemaRenameMap)) {
        rawSchemas[qualName] = rewriteLocalSchemaRefs(rawSchemas[qualName], schemaRenameMap);
        void origName;
      }

      // Capture ALL Citi exampleResponses across all APIs and markets for .env & OpenAPI export
      for (const [respKey, respVal] of Object.entries<any>(exampleResponses)) {
        if (respVal === undefined || respVal === null) continue;
        const cleanApi = apiId.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
        const cleanResp = respKey.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
        let envKey = `CITI_RESPONSE_${apiCountry.toUpperCase()}_${cleanApi}_${cleanResp}`;
        if (seenResponseEnvKeys.has(envKey)) {
          envKey = `${envKey}_${citiResponsesList.length + 1}`;
        }
        seenResponseEnvKeys.add(envKey);
        citiResponsesList.push({
          envKey,
          key: respKey,
          market: apiMarket,
          countryCode: apiCountry,
          businessCode,
          apiId,
          apiTitle,
          statusCodes: [],
          value: respVal,
        });
      }

      const apiPaths = api.paths && typeof api.paths === 'object' ? api.paths : {};
      let apiEndpointCount = 0;

      for (const [pathKey, pathObj] of Object.entries<any>(apiPaths)) {
        if (!pathObj || typeof pathObj !== 'object') continue;
        const pathLevelParams = Array.isArray(pathObj.parameters) ? pathObj.parameters : [];
        const methods: Array<'get' | 'post' | 'put' | 'delete' | 'patch' | 'options' | 'head'> = [
          'get', 'post', 'put', 'delete', 'patch', 'options', 'head'
        ];

        for (const m of methods) {
          const op = pathObj[m];
          if (!op || typeof op !== 'object') continue;

          const dedupEpKey = `${countryCode}:${businessCode}:${apiTitle}:${m.toUpperCase()}:${baseUrl}:${pathKey}`;
          if (seenEndpointKeys.has(dedupEpKey)) continue;
          seenEndpointKeys.add(dedupEpKey);

          apiEndpointCount++;
          marketEntry.endpointCount++;

          const opExNode = apiExamplesPaths[pathKey]?.[m] || {};
          const opExamples = opExNode?.parameters || [];
          const exHeadersObj = opExNode?.headers && typeof opExNode.headers === 'object' && !Array.isArray(opExNode.headers)
            ? opExNode.headers
            : {};
          const exampleByName = new Map<string, any>();
          if (Array.isArray(opExamples)) {
            for (const ex of opExamples) {
              if (ex && ex.name !== undefined && ex.value !== undefined) {
                exampleByName.set(String(ex.name), ex.value);
              }
            }
          }
          for (const [hk, hv] of Object.entries(exHeadersObj)) {
            if (!exampleByName.has(hk)) exampleByName.set(hk, hv);
          }

          const rawOpTags = Array.isArray(op.tags) && op.tags.length > 0 ? op.tags : [category];
          const opTags = Array.from(new Set([...rawOpTags, `${apiCountry.toUpperCase()} (${businessCode.toUpperCase()})`, lob]));
          opTags.forEach((t: string) => tagsSet.add(t));

          const opParams = [...pathLevelParams, ...(Array.isArray(op.parameters) ? op.parameters : [])];
          const parsedParams: ParameterDef[] = [];
          const seenParamKey = new Set<string>();
          let bodyParam: any = null;

          for (const p of opParams) {
            if (!p || typeof p !== 'object') continue;
            if (p.in === 'body') {
              bodyParam = p;
            } else {
              const pKey = `${p.in || 'header'}:${(p.name || 'param').toLowerCase()}`;
              if (seenParamKey.has(pKey)) continue;
              seenParamKey.add(pKey);
              const exVal = exampleByName.get(p.name) ?? p['x-example'] ?? p.example ?? p.schema?.example ?? p.default;
              parsedParams.push({
                name: p.name || 'param',
                in: p.in || 'header',
                required: !!p.required,
                type: p.type || p.schema?.type || 'string',
                description: p.description || '',
                example: exVal,
                default: typeof exVal === 'string' || typeof exVal === 'number' ? exVal : p.default,
                schema: Object.keys(schemaRenameMap).length > 0 ? rewriteLocalSchemaRefs(p.schema, schemaRenameMap) : p.schema,
              });
            }
          }

          for (const [hk, hv] of Object.entries(exHeadersObj)) {
            const hKey = `header:${hk.toLowerCase()}`;
            if (!seenParamKey.has(hKey)) {
              seenParamKey.add(hKey);
              parsedParams.push({
                name: hk,
                in: 'header',
                required: false,
                type: 'string',
                description: 'Extracted from apiExamples headers',
                example: hv,
                default: typeof hv === 'string' || typeof hv === 'number' ? hv : undefined,
              });
            }
          }

          let requestBodyDef: EndpointDef['requestBody'] = undefined;
          if (bodyParam) {
            const refStr = bodyParam.schema?.$ref || '';
            const refName = typeof refStr === 'string' ? refStr.replace(/^#\/(definitions|components\/schemas)\//, '') : '';
            const resolvedSchema = refName && definitions[refName] ? definitions[refName] : bodyParam.schema;
            const samplePayload =
              exampleByName.get(bodyParam.name) ??
              (refName ? exampleResponses[refName] : undefined) ??
              generateMockData(resolvedSchema);

            requestBodyDef = {
              description: bodyParam.description || `${apiTitle} Request Payload`,
              required: !!bodyParam.required,
              contentTypes: ['application/json'],
              schema: Object.keys(schemaRenameMap).length > 0 ? rewriteLocalSchemaRefs(bodyParam.schema, schemaRenameMap) : bodyParam.schema,
              samplePayload,
            };
          }

          const responses: ResponseDef[] = [];
          if (op.responses && typeof op.responses === 'object') {
            for (const [status, respObj] of Object.entries<any>(op.responses)) {
              const refStr = respObj?.schema?.$ref || '';
              const refName = typeof refStr === 'string' ? refStr.replace(/^#\/(definitions|components\/schemas)\//, '') : '';
              const resolvedSchema = refName && definitions[refName] ? definitions[refName] : respObj?.schema;
              const respExample =
                respObj?.examples?.['application/json'] ??
                (refName ? exampleResponses[refName] : undefined) ??
                exampleResponses[status] ??
                (resolvedSchema ? generateMockData(resolvedSchema) : undefined);

              // Record status association on matching citiResponsesList entries
              if (refName || exampleResponses[status] !== undefined) {
                for (const rec of citiResponsesList) {
                  if (rec.apiId === apiId && rec.countryCode === apiCountry && (rec.key === refName || rec.key === status)) {
                    if (!rec.statusCodes.includes(status)) rec.statusCodes.push(status);
                  }
                }
              }

              responses.push({
                status,
                description: respObj?.description || '',
                schema: Object.keys(schemaRenameMap).length > 0 ? rewriteLocalSchemaRefs(respObj?.schema, schemaRenameMap) : respObj?.schema,
                example: respExample,
              });
            }
          }

          endpoints.push({
            id: `${apiCountry}_${businessCode}_${apiId}_${m.toUpperCase()}_${pathKey.replace(/[^a-zA-Z0-9_]/g, '_')}`,
            path: pathKey,
            method: m.toUpperCase() as any,
            operationId: op.operationId || `${m}_${apiName}_${pathKey.replace(/[^a-zA-Z0-9_]/g, '_')}`,
            summary: op.summary || `${apiTitle}: ${m.toUpperCase()} ${pathKey}`,
            description: op.description || api.description || '',
            tags: opTags,
            parameters: parsedParams,
            requestBody: requestBodyDef,
            responses,
            baseUrl,
            apiId,
            apiTitle,
            apiName,
            market: apiMarket,
            marketCountryCode: apiCountry,
            businessCode,
            lob,
            category,
            oauthToken,
            docPath: api.path || '',
          });
        }
      }

      marketEntry.apiCount++;
      apisSummary.push({
        id: apiId,
        title: apiTitle,
        name: apiName,
        revision: String(api.revision || '1'),
        access: api.access || 'public',
        market: apiMarket,
        marketCountryCode: apiCountry,
        businessCode,
        lob,
        category,
        description: api.description || '',
        baseUrl,
        docPath: api.path || '',
        oauthToken,
        endpointCount: apiEndpointCount,
        exampleResponseKeys: Object.keys(exampleResponses),
        exampleResponses,
      });
    }
  }

  const markets = Array.from(marketMap.values());
  const marketLabels = markets.map(m => `${m.market} (${m.countryCode.toUpperCase()})`).join(', ');
  const parsedHeaders = collectHeadersFromEndpoints(endpoints, true);

  return {
    id: fileName.replace(/[^a-zA-Z0-9_-]/g, '_'),
    fileName,
    fileSize,
    format: 'citi_catalog',
    title: `Citibank Multi-Market OpenAPI Catalog (${fileName})`,
    version: '3.1.0-citi-portal',
    description: `Multi-region Citi Developer Portal catalog covering ${markets.length} markets (${marketLabels}) with ${apisSummary.length} APIs, ${endpoints.length} executable endpoints, ${parsedHeaders.length} HTTP headers, and ${citiResponsesList.length} response payloads.`,
    servers: servers.length > 0 ? servers : [{ url: 'https://127.0.0.1/openapi/v1', description: 'Citi Local Sandbox', environment: 'mock' }],
    tags: Array.from(tagsSet),
    endpoints,
    schemasCount: Object.keys(rawSchemas).length,
    rawSchemas,
    parsedHeaders,
    totalCitiResponses: citiResponsesList.length,
    citiCatalog: {
      envelopesParsed: envelopes.length,
      markets,
      apis: apisSummary,
      exampleResponses: citiResponsesList,
    },
  };
}

/**
 * Main function to parse a file from disk
 */
export function parseSpecFile(filePath: string): ParsedSpec | null {
  const fileName = path.basename(filePath);
  const stats = fs.statSync(filePath);
  const content = fs.readFileSync(filePath, 'utf-8');

  // Check XSD or XML
  if (fileName.toLowerCase().endsWith('.xsd') || fileName.toLowerCase().endsWith('.xsd.xml') ||
      content.includes('<xsd:schema') || content.includes('<xs:schema') || content.includes('<schema')) {
    return parseXsd(content, fileName, stats.size);
  }

  // Check JSON (single document or concatenated JSON envelopes like openapi-1.json)
  if (fileName.toLowerCase().endsWith('.json') || fileName.toLowerCase().endsWith('.txt')) {
    const docs = extractJsonDocuments(content);
    if (docs.length > 0) {
      // Multi-envelope or single-envelope Citibank Developer Portal catalog
      const citiEnvelopes = docs.filter(d => d && typeof d === 'object' && Array.isArray(d.data?.apis));
      if (citiEnvelopes.length > 0) {
        return parseCitiCatalogEnvelopes(citiEnvelopes, fileName, stats.size);
      }

      const parsedJson = docs[0];
      if (parsedJson.info && parsedJson.item && (parsedJson.info.schema || parsedJson.info._postman_id)) {
        return parsePostman(parsedJson, fileName, stats.size);
      }

      if (parsedJson.openapi && String(parsedJson.openapi).startsWith('3.')) {
        return parseOpenApi3(parsedJson, fileName, stats.size);
      }

      if (parsedJson.swagger === '2.0' || parsedJson.swagger === 2.0) {
        return parseSwagger2(parsedJson, fileName, stats.size);
      }

      // Generic JSON containing paths
      if (parsedJson.paths) {
        return parseOpenApi3(parsedJson, fileName, stats.size);
      }
    }
  }

  // Check YAML
  try {
    const parsedYaml = YAML.parse(content);
    if (parsedYaml && typeof parsedYaml === 'object') {
      if (parsedYaml.openapi && String(parsedYaml.openapi).startsWith('3.')) {
        return parseOpenApi3(parsedYaml, fileName, stats.size);
      }
      if (parsedYaml.swagger === '2.0' || parsedYaml.swagger === 2.0) {
        return parseSwagger2(parsedYaml, fileName, stats.size);
      }
      if (parsedYaml.paths) {
        return parseOpenApi3(parsedYaml, fileName, stats.size);
      }
    }
  } catch (err: any) {
    return {
      id: fileName.replace(/[^a-zA-Z0-9_-]/g, '_'),
      fileName,
      fileSize: stats.size,
      format: 'unknown',
      title: fileName,
      version: '1.0.0',
      description: `Parsing error: ${err.message}`,
      servers: [],
      tags: [],
      endpoints: [],
      schemasCount: 0,
      errors: [err.message],
    };
  }

  return null;
}

/**
 * Generates sample XML string from XSD complexType or element
 */
export function generateSampleXml(
  name: string,
  complexType: XsdComplexType,
  allTypes?: Record<string, XsdComplexType>,
  depth = 0
): string {
  if (depth > 5) return `<${name}>...</${name}>`;

  const attrs = (complexType.attributes || [])
    .map(a => ` ${a.name}="sample_${a.type || 'value'}"`)
    .join('');

  if (!complexType.elements || complexType.elements.length === 0) {
    return `<${name}${attrs}>SampleValue</${name}>`;
  }

  const indent = '  '.repeat(depth + 1);
  const childXml = complexType.elements.map(el => {
    const childName = el.name;
    const refChildType = allTypes && el.type ? allTypes[el.type] : undefined;
    if (refChildType) {
      return generateSampleXml(childName, refChildType, allTypes, depth + 1);
    }
    return `${indent}<${childName}>${el.type || 'sample_data'}</${childName}>`;
  }).join('\n');

  return `<${name}${attrs}>\n${childXml}\n${'  '.repeat(depth)}</${name}>`;
}
