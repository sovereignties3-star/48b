import React, { useMemo, useState } from 'react';
import { MainTabType, NAV_GROUPS, PINNED_TABS } from './Navbar';
import { buildHomeTabsCatalog, filterHomeTabs } from '../utils/homeTabs';
import { Layers, Search, X, ExternalLink } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface DashboardSlideGridProps {
  activeTab: MainTabType;
  onSelectTab: (tab: MainTabType) => void;
}

export const DashboardSlideGrid: React.FC<DashboardSlideGridProps> = ({ activeTab, onSelectTab }) => {
  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const allTabs = useMemo(() => buildHomeTabsCatalog(PINNED_TABS, NAV_GROUPS), []);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: allTabs.length };
    for (const tab of allTabs) {
      counts[tab.categoryKey] = (counts[tab.categoryKey] || 0) + 1;
    }
    return counts;
  }, [allTabs]);

  const categories = useMemo(
    () => [
      { key: 'all', label: 'All Tabs' },
      { key: 'core', label: 'Pinned Core' },
      ...NAV_GROUPS.map((g) => ({ key: g.key, label: g.label })),
    ],
    []
  );

  const visibleTabs = useMemo(
    () => filterHomeTabs(allTabs, search, selectedCategory),
    [allTabs, search, selectedCategory]
  );

  return (
    <section
      aria-label="All Platform Tabs"
      className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 sm:p-5 shadow-xl mb-6 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 px-1">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider tabular-nums">
                All Platform Modules &amp; Brand Integrations ({allTabs.length})
              </h2>
              <button
                type="button"
                onClick={() => onSelectTab('brand-ecosystem')}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-300 hover:text-white transition cursor-pointer whitespace-nowrap"
              >
                <span>Brand &amp; Logo Matrix</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
            <p className="text-[11px] text-[#8B949E] font-mono tabular-nums">
              Showing {visibleTabs.length} of {allTabs.length} workspaces · Authentic brand marks &amp; compliance-safe wordmarks
            </p>
          </div>
        </div>

        <div className="relative w-full lg:w-96">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Search all home screen tabs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Filter all ${allTabs.length} tabs (MCP, Citi, Plaid, AWS...)`}
            className="w-full bg-[#0d1117] border border-[#30363D] focus:border-indigo-500 rounded-lg pl-9 pr-8 py-2 text-xs text-white placeholder-gray-500 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear tab search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 px-1">
        {categories.map((cat) => {
          const active = selectedCategory === cat.key;
          const count = categoryCounts[cat.key] || 0;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setSelectedCategory(cat.key)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer whitespace-nowrap tabular-nums ${
                active
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-[#0d1117] border-[#30363D] text-[#8B949E] hover:text-white hover:border-gray-500'
              }`}
            >
              {cat.label} ({count})
            </button>
          );
        })}
      </div>

      {visibleTabs.length === 0 ? (
        <div className="bg-[#0d1117] border border-[#30363D] rounded-xl p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-white">No tabs match &ldquo;{search}&rdquo;</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedCategory('all');
            }}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div
          data-testid="home-all-tabs-grid"
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-2"
        >
          {visibleTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                title={`${tab.title} — ${tab.description}`}
                className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-2.5 cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600/20 border-indigo-400 text-white shadow-md ring-1 ring-indigo-400/50'
                    : 'bg-[#0d1117] border-[#30363D] hover:border-indigo-500/60 hover:bg-[#131922] text-gray-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <BrandMark tabId={tab.id} size="xs" />
                  <span className="text-[10px] font-mono text-[#8B949E] font-medium truncate max-w-[92px]">
                    {tab.badge}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate text-white">{tab.title}</p>
                  <p className="text-[10px] text-[#8B949E] truncate">{tab.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default DashboardSlideGrid;
