import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Download, RotateCcw, Search } from 'lucide-react';
import {
  API_CATALOG,
  buildExampleValue,
  describeSchema,
  getCachedSpec,
  loadSwaggerSpec,
  shortenDefName,
  type ApiSpecId,
  type HttpMethod,
  type NormalizedSwaggerSpec,
} from '../data/swaggerCatalog';

type ApiTab = 'endpoints' | 'schemas' | 'raw';

const ENDPOINTS_PAGE_SIZE = 50;
const SCHEMAS_INITIAL_LIMIT = 80;
const RAW_PREVIEW_BYTE_LIMIT = 150_000;
const RAW_PREVIEW_LINE_LIMIT = 300;

interface IdentityApiViewProps {
  initialSpecId?: ApiSpecId;
  onSpecChange?: (specId: ApiSpecId) => void;
}

export function IdentityApiView({ initialSpecId = 'crm', onSpecChange }: IdentityApiViewProps) {
  const [selectedSpecId, setSelectedSpecId] = useState<ApiSpecId>(initialSpecId);
  const [spec, setSpec] = useState<NormalizedSwaggerSpec | null>(() => getCachedSpec(initialSpecId));
  const [isLoading, setIsLoading] = useState<boolean>(() => !getCachedSpec(initialSpecId));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const [activeTab, setActiveTab] = useState<ApiTab>('endpoints');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<'all' | HttpMethod>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [expandedId, setExpandedId] = useState<string>('');
  const [expandedEnums, setExpandedEnums] = useState<Record<string, boolean>>({});

  const [selectedSchemaName, setSelectedSchemaName] = useState<string>('');
  const [schemaSearch, setSchemaSearch] = useState<string>('');
  const [schemaLimit, setSchemaLimit] = useState<number>(SCHEMAS_INITIAL_LIMIT);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [rawJsonState, setRawJsonState] = useState<{
    specId: ApiSpecId | null;
    text: string;
    lineCount: number;
    preview: string;
    truncated: boolean;
  }>({ specId: null, text: '', lineCount: 0, preview: '', truncated: false });

  useEffect(() => {
    setSelectedSpecId(initialSpecId);
  }, [initialSpecId]);

  const catalogEntry = useMemo(
    () => API_CATALOG.find((c) => c.id === selectedSpecId) ?? API_CATALOG[0],
    [selectedSpecId]
  );

  // Reset filters whenever spec changes
  const handleSelectSpec = (nextId: ApiSpecId) => {
    if (nextId === selectedSpecId) return;
    setSelectedSpecId(nextId);
    onSpecChange?.(nextId);
    setTagFilter('all');
    setMethodFilter('all');
    setSearchQuery('');
    setPage(1);
    setExpandedId('');
    setExpandedEnums({});
    setSchemaSearch('');
    setSchemaLimit(SCHEMAS_INITIAL_LIMIT);
  };

  useEffect(() => {
    let cancelled = false;
    const cached = getCachedSpec(selectedSpecId);
    if (cached) {
      setSpec(cached);
      setIsLoading(false);
      setLoadError(null);
      setSelectedSchemaName((prev) =>
        prev && cached.definitions[prev] ? prev : (cached.definitionNames[0] ?? '')
      );
      setExpandedId((prev) =>
        prev && cached.endpoints.some((e) => e.id === prev) ? prev : (cached.endpoints[0]?.id ?? '')
      );
      return;
    }

    setIsLoading(true);
    setLoadError(null);
    loadSwaggerSpec(selectedSpecId)
      .then((loaded) => {
        if (cancelled) return;
        setSpec(loaded);
        setSelectedSchemaName(loaded.definitionNames[0] ?? '');
        setExpandedId(loaded.endpoints[0]?.id ?? '');
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to load specification.');
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedSpecId, retryToken]);

  // Lazily serialize raw JSON only when Raw tab is active
  useEffect(() => {
    if (activeTab !== 'raw' || !spec) return;
    if (rawJsonState.specId === selectedSpecId && rawJsonState.text) return;

    const text = JSON.stringify(spec.doc, null, 2);
    const lines = text.split('\n');
    const truncated = text.length > RAW_PREVIEW_BYTE_LIMIT || lines.length > RAW_PREVIEW_LINE_LIMIT;
    const preview = truncated ? lines.slice(0, RAW_PREVIEW_LINE_LIMIT).join('\n') : text;
    setRawJsonState({
      specId: selectedSpecId,
      text,
      lineCount: lines.length,
      preview,
      truncated,
    });
  }, [activeTab, spec, selectedSpecId, rawJsonState.specId, rawJsonState.text]);

  // Reset pagination when filters change
  useEffect(() => {
    setPage(1);
  }, [tagFilter, methodFilter, searchQuery]);

  const filteredEndpoints = useMemo(() => {
    if (!spec) return [];
    const q = searchQuery.trim().toLowerCase();
    return spec.endpoints.filter((ep) => {
      if (tagFilter !== 'all' && ep.tag !== tagFilter) return false;
      if (methodFilter !== 'all' && ep.method !== methodFilter) return false;
      if (!q) return true;
      if (
        ep.method.toLowerCase().includes(q) ||
        ep.path.toLowerCase().includes(q) ||
        ep.operationId.toLowerCase().includes(q) ||
        ep.tag.toLowerCase().includes(q)
      ) {
        return true;
      }
      const paramText = ep.parameters
        .map((p) => {
          const enumStr = p.enum ? p.enum.join(' ') : '';
          return `${p.name} ${describeSchema(p.schema).label} ${enumStr}`;
        })
        .join(' ');
      const respText = ep.responses
        .map((r) => `${r.status} ${r.description} ${describeSchema(r.schema).label}`)
        .join(' ');
      return `${paramText} ${respText}`.toLowerCase().includes(q);
    });
  }, [spec, tagFilter, methodFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredEndpoints.length / ENDPOINTS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * ENDPOINTS_PAGE_SIZE;
  const visibleEndpoints = useMemo(
    () => filteredEndpoints.slice(pageStart, pageStart + ENDPOINTS_PAGE_SIZE),
    [filteredEndpoints, pageStart]
  );

  const filteredSchemas = useMemo(() => {
    if (!spec) return [];
    const q = schemaSearch.trim().toLowerCase();
    if (!q) return spec.definitionNames;
    return spec.definitionNames.filter((name) => {
      if (name.toLowerCase().includes(q)) return true;
      if (shortenDefName(name).toLowerCase().includes(q)) return true;
      const def = spec.definitions[name];
      if (!def?.properties) return false;
      return Object.keys(def.properties).some((k) => k.toLowerCase().includes(q));
    });
  }, [spec, schemaSearch]);

  const visibleSchemas = useMemo(
    () => filteredSchemas.slice(0, schemaLimit),
    [filteredSchemas, schemaLimit]
  );

  const activeSchema = spec?.definitions[selectedSchemaName];
  const requiredSet = useMemo(
    () => new Set(activeSchema?.required ?? []),
    [activeSchema]
  );

  const examplePayload = useMemo(() => {
    if (!spec || !activeSchema) return '{}';
    const initialVisited = selectedSchemaName ? new Set([selectedSchemaName]) : new Set<string>();
    return JSON.stringify(
      buildExampleValue(spec.definitions, activeSchema, 0, initialVisited),
      null,
      2
    );
  }, [spec, activeSchema, selectedSchemaName]);

  const jumpToSchema = (refName: string) => {
    setSelectedSchemaName(refName);
    setSchemaSearch('');
    setActiveTab('schemas');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getFullJsonText = async (): Promise<string> => {
    if (rawJsonState.specId === selectedSpecId && rawJsonState.text) {
      return rawJsonState.text;
    }
    if (spec) {
      return JSON.stringify(spec.doc, null, 2);
    }
    const resp = await fetch(catalogEntry.publicUrl);
    return resp.text();
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // Clipboard API unavailable in restricted iframe
    }
  };

  const handleCopyFullJson = async (key: string) => {
    try {
      const text = await getFullJsonText();
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // Clipboard API unavailable in restricted iframe
    }
  };

  const handleDownloadJson = () => {
    const a = document.createElement('a');
    a.href = catalogEntry.publicUrl;
    a.download = catalogEntry.downloadFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const getMethodColor = (method: HttpMethod) => {
    if (method === 'GET') return 'text-lapis dark:text-brass';
    if (method === 'DELETE') return 'text-red-800 dark:text-red-300';
    return 'text-bronze dark:text-brass';
  };

  const endpointCount = spec?.endpoints.length ?? catalogEntry.endpointCount;
  const tagCount = spec?.tags.length ?? catalogEntry.tagCount;
  const schemaCount = spec?.definitionNames.length ?? catalogEntry.schemaCount;
  const swaggerVersion = spec?.doc.swagger ?? catalogEntry.swaggerVersion;
  const specTitle = spec?.doc.info.title ?? catalogEntry.title;
  const specVersion = spec?.doc.info.version ?? catalogEntry.version;

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-10 md:py-14 space-y-10">
      {/* Specification Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-paper-border dark:border-obsidian-border pb-5">
        <div
          role="tablist"
          aria-label="Select API specification"
          className="inline-flex flex-wrap items-center p-1 bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border"
        >
          {API_CATALOG.map((item) => {
            const active = item.id === selectedSpecId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectSpec(item.id)}
                className={`px-4 py-2 text-xs font-mono whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-paper dark:bg-obsidian text-paper-ink dark:text-obsidian-ink font-medium'
                    : 'text-paper-muted dark:text-obsidian-muted hover:text-paper-ink dark:hover:text-obsidian-ink'
                }`}
              >
                {item.shortLabel} · {item.version}
              </button>
            );
          })}
        </div>

        <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted tabular-nums">
          {API_CATALOG.length} Swagger 2.0 specifications archived
        </p>
      </div>

      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-paper-border dark:border-obsidian-border pb-8">
        <div className="space-y-3 max-w-3xl">
          <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted tabular-nums">
            Swagger {swaggerVersion} · Version {specVersion} · {catalogEntry.repoPath}
          </p>
          <h1
            className="font-display font-medium text-paper-ink dark:text-obsidian-ink editorial-balance leading-[1.06]"
            style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
          >
            {specTitle}
          </h1>
          <p className="text-[15.5px] leading-relaxed text-paper-muted dark:text-obsidian-muted">
            {catalogEntry.summary}
          </p>
          {(spec?.securityDefs.length ?? 0) > 0 && (
            <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">
              Authentication:{' '}
              {spec!.securityDefs
                .map((s) => `${s.key} (${s.in ?? s.type}${s.name ? ` · ${s.name}` : ''})`)
                .join(' / ')}
              {spec!.securityDefs[0]?.description ? ` — ${spec!.securityDefs[0].description}` : ''}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => handleCopyFullJson('raw-top')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink hover:border-bronze dark:hover:border-brass disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'raw-top' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedKey === 'raw-top' ? 'Copied JSON' : 'Copy JSON'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-paper-ink text-paper hover:bg-bronze dark:bg-obsidian-ink dark:text-obsidian dark:hover:bg-brass transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Spec</span>
          </button>
        </div>
      </header>

      {/* Unboxed 4-column summary strip */}
      <dl className="grid grid-cols-2 lg:grid-cols-4 border-b border-paper-border dark:border-obsidian-border pb-6 gap-6">
        <div>
          <dt className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Specification Format</dt>
          <dd className="font-display text-2xl md:text-3xl font-medium text-paper-ink dark:text-obsidian-ink mt-1 tabular-nums">
            Swagger {swaggerVersion}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Operations Indexed</dt>
          <dd className="font-display text-2xl md:text-3xl font-medium text-paper-ink dark:text-obsidian-ink mt-1 tabular-nums">
            {endpointCount.toLocaleString()} Endpoints
          </dd>
        </div>
        <div>
          <dt className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Service Groups</dt>
          <dd className="font-display text-2xl md:text-3xl font-medium text-paper-ink dark:text-obsidian-ink mt-1 tabular-nums">
            {tagCount.toLocaleString()} {tagCount === 1 ? 'Tag' : 'Tags'}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Data Definitions</dt>
          <dd className="font-display text-2xl md:text-3xl font-medium text-paper-ink dark:text-obsidian-ink mt-1 tabular-nums">
            {schemaCount.toLocaleString()} Schemas
          </dd>
        </div>
      </dl>

      {/* Loading & Error states */}
      {isLoading && (
        <div className="py-20 text-center border-y border-paper-border dark:border-obsidian-border space-y-2">
          <p className="font-display text-2xl text-paper-ink dark:text-obsidian-ink">
            Loading {catalogEntry.title}…
          </p>
          <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">
            Fetching {catalogEntry.repoPath} ({catalogEntry.endpointCount.toLocaleString()} endpoints ·{' '}
            {catalogEntry.schemaCount.toLocaleString()} schemas)
          </p>
        </div>
      )}

      {!isLoading && loadError && (
        <div className="py-16 text-center border-y border-paper-border dark:border-obsidian-border space-y-4">
          <p className="font-display text-2xl text-paper-ink dark:text-obsidian-ink">
            Could not load specification
          </p>
          <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">{loadError}</p>
          <button
            type="button"
            onClick={() => setRetryToken((t) => t + 1)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-mono border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink hover:border-bronze dark:hover:border-brass cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry Load</span>
          </button>
        </div>
      )}

      {!isLoading && !loadError && spec && (
        <>
          {/* Primary Workspace Mode Segmented Switch */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="API specification view"
              className="inline-flex items-center p-1 bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border w-fit"
            >
              {(
                [
                  { id: 'endpoints', label: `Endpoints (${spec.endpoints.length.toLocaleString()})` },
                  { id: 'schemas', label: `Schemas (${spec.definitionNames.length.toLocaleString()})` },
                  { id: 'raw', label: 'Raw JSON' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-mono whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-paper dark:bg-obsidian text-paper-ink dark:text-obsidian-ink font-medium'
                      : 'text-paper-muted dark:text-obsidian-muted hover:text-paper-ink dark:hover:text-obsidian-ink'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === 'endpoints' && (
              <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted tabular-nums">
                {filteredEndpoints.length === 0
                  ? '0 matching operations'
                  : `Showing ${pageStart + 1}–${Math.min(pageStart + ENDPOINTS_PAGE_SIZE, filteredEndpoints.length)} of ${filteredEndpoints.length.toLocaleString()} matching`}
              </p>
            )}
          </div>

          {/* ENDPOINTS TAB */}
          {activeTab === 'endpoints' && (
            <section className="space-y-6">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-paper-muted dark:text-obsidian-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter by path, operationId, parameter, or model..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink placeholder:text-paper-muted/70 dark:placeholder:text-obsidian-muted/70 focus:outline-none focus:border-bronze dark:focus:border-brass"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {spec.tags.length > 6 ? (
                    <label className="inline-flex items-center gap-2 text-xs font-mono text-paper-muted dark:text-obsidian-muted">
                      <span className="sr-only">Filter by tag</span>
                      <select
                        value={tagFilter}
                        onChange={(e) => setTagFilter(e.target.value)}
                        className="px-3 py-2 text-xs font-mono bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink focus:outline-none focus:border-bronze dark:focus:border-brass cursor-pointer max-w-[240px]"
                      >
                        <option value="all">All Tags ({spec.tags.length})</option>
                        {spec.tags.map((tag) => (
                          <option key={tag} value={tag}>
                            {tag}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <div className="inline-flex flex-wrap items-center p-1 bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border">
                      {['all', ...spec.tags].map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setTagFilter(tag)}
                          className={`px-3 py-1.5 text-xs font-mono whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            tagFilter === tag
                              ? 'bg-paper dark:bg-obsidian text-paper-ink dark:text-obsidian-ink font-medium'
                              : 'text-paper-muted dark:text-obsidian-muted hover:text-paper-ink dark:hover:text-obsidian-ink'
                          }`}
                        >
                          {tag === 'all' ? 'All Tags' : tag}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="inline-flex flex-wrap items-center p-1 bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border">
                    {(['all', ...spec.methods] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMethodFilter(m)}
                        className={`px-3 py-1.5 text-xs font-mono whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          methodFilter === m
                            ? 'bg-paper dark:bg-obsidian text-paper-ink dark:text-obsidian-ink font-medium'
                            : 'text-paper-muted dark:text-obsidian-muted hover:text-paper-ink dark:hover:text-obsidian-ink'
                        }`}
                      >
                        {m === 'all' ? 'All' : m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {filteredEndpoints.length === 0 ? (
                <div className="py-14 text-center border-y border-paper-border dark:border-obsidian-border space-y-3">
                  <p className="font-display text-2xl text-paper-ink dark:text-obsidian-ink">
                    No matching endpoints
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setTagFilter('all');
                      setMethodFilter('all');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 text-xs font-mono border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink hover:border-bronze cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-paper-border dark:divide-obsidian-border border-y border-paper-border dark:border-obsidian-border">
                    {visibleEndpoints.map((ep) => {
                      const isOpen = expandedId === ep.id;
                      return (
                        <div key={ep.id}>
                          <button
                            type="button"
                            onClick={() => setExpandedId(isOpen ? '' : ep.id)}
                            aria-expanded={isOpen}
                            className="w-full py-4 px-2 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-baseline text-left hover:bg-paper-surface/60 dark:hover:bg-obsidian-surface/60 transition-colors cursor-pointer"
                          >
                            <span className={`md:col-span-1 font-mono text-xs font-medium ${getMethodColor(ep.method)}`}>
                              {ep.method}
                            </span>
                            <span className="md:col-span-6 font-mono text-sm text-paper-ink dark:text-obsidian-ink break-all">
                              {ep.path}
                            </span>
                            <span className="md:col-span-2 text-xs text-paper-muted dark:text-obsidian-muted font-mono truncate">
                              {ep.tag}
                            </span>
                            <div className="md:col-span-3 flex items-center md:justify-end gap-3 text-xs font-mono text-paper-muted dark:text-obsidian-muted">
                              <span className="truncate max-w-[180px]">{ep.operationId}</span>
                              {isOpen ? (
                                <ChevronUp className="w-4 h-4 shrink-0 text-paper-ink dark:text-obsidian-ink" />
                              ) : (
                                <ChevronDown className="w-4 h-4 shrink-0" />
                              )}
                            </div>
                          </button>

                          {isOpen && (
                            <div className="bg-paper-surface dark:bg-obsidian-surface border-t border-paper-border/60 dark:border-obsidian-border/60 px-4 py-6 md:px-8 space-y-6">
                              <div className="flex flex-wrap items-baseline justify-between gap-4 text-xs font-mono text-paper-muted dark:text-obsidian-muted">
                                <div className="space-x-3 break-all">
                                  <span>
                                    Operation:{' '}
                                    <strong className="text-paper-ink dark:text-obsidian-ink">{ep.operationId}</strong>
                                  </span>
                                  <span>· Tag: {ep.tag}</span>
                                  {ep.produces.length > 0 && <span>· Produces: {ep.produces.join(', ')}</span>}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(ep.id, `${ep.method} ${ep.path}`)}
                                  className="inline-flex items-center gap-1.5 text-bronze dark:text-brass hover:underline shrink-0 cursor-pointer"
                                >
                                  {copiedKey === ep.id ? (
                                    <Check className="w-3.5 h-3.5" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                  <span>{copiedKey === ep.id ? 'Copied Path' : 'Copy Path'}</span>
                                </button>
                              </div>

                              {ep.consumes.length > 0 && (
                                <p className="text-xs font-mono text-paper-muted dark:text-obsidian-muted">
                                  Consumes: {ep.consumes.join(' · ')}
                                </p>
                              )}

                              {/* Parameters */}
                              <div className="space-y-2">
                                <h3 className="font-display text-xl font-medium text-paper-ink dark:text-obsidian-ink">
                                  Parameters
                                </h3>
                                {ep.parameters.length === 0 ? (
                                  <p className="text-sm text-paper-muted dark:text-obsidian-muted">None.</p>
                                ) : (
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse text-xs font-mono">
                                      <thead>
                                        <tr className="border-b border-paper-border dark:border-obsidian-border text-paper-muted dark:text-obsidian-muted">
                                          <th className="py-2 pr-4 font-normal">Name</th>
                                          <th className="py-2 pr-4 font-normal">Location</th>
                                          <th className="py-2 pr-4 font-normal">Required</th>
                                          <th className="py-2 font-normal">Type / Schema</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-paper-border/60 dark:divide-obsidian-border/60">
                                        {ep.parameters.map((p) => {
                                          const desc = describeSchema(
                                            p.schema ?? {
                                              type: p.type,
                                              format: p.format,
                                              items: p.items,
                                              enum: p.enum,
                                            }
                                          );
                                          const enumKey = `${ep.id}::${p.in}::${p.name}`;
                                          const showAllEnum = Boolean(expandedEnums[enumKey]);
                                          const enumValues = p.enum ?? [];
                                          const hasManyEnum = enumValues.length > 6;
                                          const shownEnum =
                                            hasManyEnum && !showAllEnum ? enumValues.slice(0, 6) : enumValues;

                                          return (
                                            <tr key={`${p.in}-${p.name}`}>
                                              <td className="py-2.5 pr-4 text-paper-ink dark:text-obsidian-ink font-medium align-top">
                                                {p.name}
                                              </td>
                                              <td className="py-2.5 pr-4 text-paper-muted dark:text-obsidian-muted align-top">
                                                {p.in}
                                              </td>
                                              <td className="py-2.5 pr-4 text-paper-muted dark:text-obsidian-muted align-top">
                                                {p.required ? 'Yes' : 'Optional'}
                                              </td>
                                              <td className="py-2.5 align-top space-y-1.5">
                                                {desc.refName ? (
                                                  <button
                                                    type="button"
                                                    onClick={() => jumpToSchema(desc.refName!)}
                                                    title={desc.label}
                                                    className="text-bronze dark:text-brass hover:underline text-left break-all cursor-pointer"
                                                  >
                                                    {desc.shortLabel}
                                                  </button>
                                                ) : (
                                                  <span className="text-paper-ink dark:text-obsidian-ink">
                                                    {desc.label}
                                                  </span>
                                                )}
                                                {(p.default !== undefined || p.collectionFormat || p.maxLength !== undefined) && (
                                                  <p className="text-[11px] text-paper-muted dark:text-obsidian-muted">
                                                    {[
                                                      p.default !== undefined ? `default: ${String(p.default)}` : '',
                                                      p.collectionFormat ? `format: ${p.collectionFormat}` : '',
                                                      p.maxLength !== undefined ? `maxLength: ${p.maxLength}` : '',
                                                    ]
                                                      .filter(Boolean)
                                                      .join(' · ')}
                                                  </p>
                                                )}
                                                {enumValues.length > 0 && (
                                                  <div className="text-[11px] text-paper-muted dark:text-obsidian-muted leading-relaxed">
                                                    <span>Allowed: {shownEnum.join(' · ')}</span>
                                                    {hasManyEnum && (
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          setExpandedEnums((prev) => ({
                                                            ...prev,
                                                            [enumKey]: !prev[enumKey],
                                                          }))
                                                        }
                                                        className="ml-2 text-bronze dark:text-brass hover:underline cursor-pointer"
                                                      >
                                                        {showAllEnum
                                                          ? 'Show less'
                                                          : `+${enumValues.length - 6} more`}
                                                      </button>
                                                    )}
                                                  </div>
                                                )}
                                              </td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>

                              {/* Responses */}
                              <div className="space-y-2">
                                <h3 className="font-display text-xl font-medium text-paper-ink dark:text-obsidian-ink">
                                  Responses
                                </h3>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left border-collapse text-xs font-mono">
                                    <thead>
                                      <tr className="border-b border-paper-border dark:border-obsidian-border text-paper-muted dark:text-obsidian-muted">
                                        <th className="py-2 pr-4 font-normal">Status</th>
                                        <th className="py-2 pr-4 font-normal">Description</th>
                                        <th className="py-2 font-normal">Schema</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-paper-border/60 dark:divide-obsidian-border/60">
                                      {ep.responses.map((r) => {
                                        const desc = describeSchema(r.schema);
                                        return (
                                          <tr key={r.status}>
                                            <td className="py-2.5 pr-4 tabular-nums text-paper-ink dark:text-obsidian-ink font-medium align-top">
                                              {r.status}
                                            </td>
                                            <td className="py-2.5 pr-4 text-paper-muted dark:text-obsidian-muted align-top">
                                              {r.description || '—'}
                                            </td>
                                            <td className="py-2.5 align-top">
                                              {desc.refName ? (
                                                <button
                                                  type="button"
                                                  onClick={() => jumpToSchema(desc.refName!)}
                                                  title={desc.label}
                                                  className="text-bronze dark:text-brass hover:underline text-left break-all cursor-pointer"
                                                >
                                                  {desc.shortLabel}
                                                </button>
                                              ) : (
                                                <span className="text-paper-muted dark:text-obsidian-muted">
                                                  {desc.label}
                                                </span>
                                              )}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Pagination controls */}
                  {totalPages > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2 font-mono text-xs text-paper-muted dark:text-obsidian-muted">
                      <span className="tabular-nums">
                        Page {safePage} of {totalPages}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={safePage <= 1}
                          onClick={() => {
                            setPage((p) => Math.max(1, p - 1));
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="px-3.5 py-2 border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink hover:border-bronze dark:hover:border-brass disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={safePage >= totalPages}
                          onClick={() => {
                            setPage((p) => Math.min(totalPages, p + 1));
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="px-3.5 py-2 border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink hover:border-bronze dark:hover:border-brass disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {/* SCHEMAS TAB */}
          {activeTab === 'schemas' && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-4 space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-paper-muted dark:text-obsidian-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={schemaSearch}
                    onChange={(e) => {
                      setSchemaSearch(e.target.value);
                      setSchemaLimit(SCHEMAS_INITIAL_LIMIT);
                    }}
                    placeholder={`Search ${spec.definitionNames.length} definitions...`}
                    className="w-full pl-9 pr-3 py-2 text-xs font-mono bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink focus:outline-none focus:border-bronze dark:focus:border-brass"
                  />
                </div>

                <p className="font-mono text-[11px] text-paper-muted dark:text-obsidian-muted tabular-nums">
                  {filteredSchemas.length.toLocaleString()} matching definitions
                </p>

                <div className="max-h-[600px] overflow-y-auto divide-y divide-paper-border dark:divide-obsidian-border border-y border-paper-border dark:border-obsidian-border">
                  {visibleSchemas.map((name) => {
                    const isSelected = name === selectedSchemaName;
                    const propCount = Object.keys(spec.definitions[name]?.properties ?? {}).length;
                    const shortName = shortenDefName(name);
                    return (
                      <button
                        key={name}
                        type="button"
                        title={name}
                        onClick={() => setSelectedSchemaName(name)}
                        className={`w-full py-3 px-3 flex items-baseline justify-between gap-2 text-left font-mono text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-paper-surface dark:bg-obsidian-surface text-bronze dark:text-brass font-medium'
                            : 'text-paper-ink dark:text-obsidian-ink hover:bg-paper-surface/50 dark:hover:bg-obsidian-surface/50'
                        }`}
                      >
                        <span className="truncate">{shortName}</span>
                        <span className="text-paper-muted dark:text-obsidian-muted tabular-nums shrink-0">
                          {propCount} {propCount === 1 ? 'field' : 'fields'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {filteredSchemas.length > visibleSchemas.length && (
                  <button
                    type="button"
                    onClick={() => setSchemaLimit((l) => l + 100)}
                    className="w-full py-2.5 text-xs font-mono border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink hover:border-bronze dark:hover:border-brass cursor-pointer"
                  >
                    Show more ({(filteredSchemas.length - visibleSchemas.length).toLocaleString()} remaining)
                  </button>
                )}
              </div>

              <div className="lg:col-span-8 space-y-8 min-w-0">
                <div className="border-b border-paper-border dark:border-obsidian-border pb-4 space-y-1.5">
                  <p className="font-mono text-xs text-bronze dark:text-brass">Definition Schema</p>
                  <h2 className="font-display text-3xl md:text-4xl font-medium text-paper-ink dark:text-obsidian-ink break-words">
                    {shortenDefName(selectedSchemaName)}
                  </h2>
                  {shortenDefName(selectedSchemaName) !== selectedSchemaName && (
                    <p className="font-mono text-[11px] text-paper-muted dark:text-obsidian-muted break-all">
                      {selectedSchemaName}
                    </p>
                  )}
                </div>

                {activeSchema?.properties ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs font-mono">
                      <thead>
                        <tr className="border-b border-paper-border dark:border-obsidian-border text-paper-muted dark:text-obsidian-muted">
                          <th className="py-2.5 pr-4 font-normal">Property</th>
                          <th className="py-2.5 pr-4 font-normal">Type / Ref</th>
                          <th className="py-2.5 font-normal">Constraints</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-paper-border/70 dark:divide-obsidian-border/70">
                        {Object.entries(activeSchema.properties).map(([propName, propSchema]) => {
                          const desc = describeSchema(propSchema);
                          const constraints = [
                            requiredSet.has(propName) ? 'required' : '',
                            propSchema.readOnly ? 'readOnly' : '',
                            propSchema.uniqueItems ? 'uniqueItems' : '',
                            propSchema.maxLength !== undefined ? `maxLength: ${propSchema.maxLength}` : '',
                            propSchema.minLength !== undefined ? `minLength: ${propSchema.minLength}` : '',
                            propSchema.enum ? propSchema.enum.join(' | ') : '',
                            !propSchema.enum && propSchema.format ? propSchema.format : '',
                          ]
                            .filter(Boolean)
                            .join(' · ');

                          return (
                            <tr key={propName}>
                              <td className="py-3 pr-4 text-paper-ink dark:text-obsidian-ink font-medium align-top">
                                {propName}
                              </td>
                              <td className="py-3 pr-4 align-top">
                                {desc.refName ? (
                                  <button
                                    type="button"
                                    title={desc.label}
                                    onClick={() => jumpToSchema(desc.refName!)}
                                    className="text-bronze dark:text-brass hover:underline text-left break-all cursor-pointer"
                                  >
                                    {desc.shortLabel}
                                  </button>
                                ) : (
                                  <span className="text-paper-ink dark:text-obsidian-ink">{desc.label}</span>
                                )}
                              </td>
                              <td className="py-3 text-paper-muted dark:text-obsidian-muted align-top break-words">
                                {constraints || '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-paper-muted dark:text-obsidian-muted">
                    {activeSchema?.enum
                      ? `Enum values: ${activeSchema.enum.join(' · ')}`
                      : `Schema type: ${describeSchema(activeSchema).label}`}
                  </p>
                )}

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xl font-medium text-paper-ink dark:text-obsidian-ink">
                      Example JSON Shape
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleCopy('schema-ex', examplePayload)}
                      className="inline-flex items-center gap-1.5 font-mono text-xs text-bronze dark:text-brass hover:underline cursor-pointer"
                    >
                      {copiedKey === 'schema-ex' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedKey === 'schema-ex' ? 'Copied' : 'Copy Example'}</span>
                    </button>
                  </div>
                  <pre className="p-5 overflow-x-auto bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border font-mono text-xs leading-relaxed text-paper-ink dark:text-obsidian-ink">
                    {examplePayload}
                  </pre>
                </div>
              </div>
            </section>
          )}

          {/* RAW JSON TAB */}
          {activeTab === 'raw' && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted tabular-nums">
                  {catalogEntry.repoPath} · {rawJsonState.lineCount.toLocaleString()} lines
                  {rawJsonState.truncated
                    ? ` (previewing first ${RAW_PREVIEW_LINE_LIMIT} lines for responsiveness)`
                    : ''}
                </p>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handleCopyFullJson('raw-panel')}
                    className="inline-flex items-center gap-1.5 font-mono text-xs text-bronze dark:text-brass hover:underline cursor-pointer"
                  >
                    {copiedKey === 'raw-panel' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'raw-panel' ? 'Copied All' : 'Copy All'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="inline-flex items-center gap-1.5 font-mono text-xs text-paper-ink dark:text-obsidian-ink hover:text-bronze dark:hover:text-brass cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Full File</span>
                  </button>
                </div>
              </div>
              <pre className="max-h-[70vh] overflow-auto p-5 bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border font-mono text-xs leading-relaxed text-paper-ink dark:text-obsidian-ink">
                {rawJsonState.specId === selectedSpecId ? rawJsonState.preview : 'Formatting specification preview…'}
              </pre>
            </section>
          )}
        </>
      )}
    </div>
  );
}
