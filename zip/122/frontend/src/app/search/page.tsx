'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import FilterPanel from '@/components/FilterPanel'; // Assuming FilterPanel is in components/FilterPanel.tsx
import SearchResultItem from '@/components/SearchResultItem'; // Assuming SearchResultItem is in components/SearchResultItem.tsx

// Mock data for search results and filters. In a real application, this would come from an API.
const mockResults = [
  {
    id: 1,
    title: "H.R. 2568 (111th Congress)",
    description: "A Bill that became Public Law 111-161.",
    url: "/laws/111-161",
    type: "Bill",
    congress: 111,
    status: "Enacted",
  },
  {
    id: 2,
    title: "H.J. Res. 52 (110th Congress)",
    description: "A Continuing Resolution (CR) that became law.",
    url: "/laws/110-52",
    type: "Joint Resolution",
    congress: 110,
    status: "Enacted",
  },
  {
    id: 3,
    title: "S. Con. Res. 70 (110th Congress)",
    description: "Concurrent resolution on the budget for fiscal year 2009.",
    url: "/resolutions/110-70",
    type: "Concurrent Resolution",
    congress: 110,
    status: "Adopted",
  },
  {
    id: 4,
    title: "H. Res. 88 (111th Congress)",
    description: "A 'special rule' governing House debate on a bill.",
    url: "/resolutions/111-88",
    type: "Simple Resolution",
    congress: 111,
    status: "Adopted",
  },
  {
    id: 5,
    title: "Family and Medical Leave Act of 1993",
    description: "An Act establishing provisions for family and medical leave.",
    url: "/statutes/fmla-1993",
    type: "Statute",
    congress: 103,
    status: "Enacted",
  },
  {
    id: 6,
    title: "Communications Act of 1934",
    description: "An Act to regulate interstate and foreign communication by telegraph and telephone.",
    url: "/statutes/comms-act-1934",
    type: "Statute",
    congress: 73,
    status: "Enacted",
  },
  {
    id: 7,
    title: "Federal Civil Penalties Inflation Adjustment Act of 1990",
    description: "An Act to adjust civil monetary penalties for inflation.",
    url: "/statutes/fcpi-1990",
    type: "Statute",
    congress: 101,
    status: "Enacted",
  },
  {
    id: 8,
    title: "Classified Information Procedures Act",
    description: "An Act to provide for the protection of classified information.",
    url: "/statutes/cipa",
    type: "Statute",
    congress: 94,
    status: "Enacted",
  },
  {
    id: 9,
    title: "Agriculture, Rural Development, Food and Drug Administration, and Related Agencies Appropriations Act, 2010",
    description: "An Act making appropriations for the fiscal year ending September 30, 2010.",
    url: "/laws/111-80",
    type: "Public Law",
    congress: 111,
    status: "Enacted",
  },
  {
    id: 10,
    title: "Water Resources Development Act of 1996",
    description: "An Act to authorize the construction of certain projects for the conservation and improvement of the nation's waterways.",
    url: "/statutes/wrd-1996",
    type: "Statute",
    congress: 104,
    status: "Enacted",
  },
];

const mockFilters = {
  types: ["Bill", "Joint Resolution", "Concurrent Resolution", "Simple Resolution", "Public Law", "Statute"],
  congresses: [111, 110, 103, 73, 101, 94, 104],
  statuses: ["Enacted", "Adopted"],
};

interface SearchResult {
  id: number;
  title: string;
  description: string;
  url: string;
  type: string;
  congress: number;
  status: string;
}

interface Filters {
  types: string[];
  congresses: number[];
  statuses: string[];
}

export default function SearchPage() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [filteredResults, setFilteredResults] = useState<SearchResult[]>([]);
  const [activeFilters, setActiveFilters] = useState<{
    types: string[];
    congresses: number[];
    statuses: string[];
  }>({
    types: [],
    congresses: [],
    statuses: [],
  });

  useEffect(() => {
    // In a real app, fetch data based on query
    setResults(mockResults);
  }, [query]);

  useEffect(() => {
    let currentResults = results;

    // Apply filters
    if (activeFilters.types.length > 0) {
      currentResults = currentResults.filter(result => activeFilters.types.includes(result.type));
    }
    if (activeFilters.congresses.length > 0) {
      currentResults = currentResults.filter(result => activeFilters.congresses.includes(result.congress));
    }
    if (activeFilters.statuses.length > 0) {
      currentResults = currentResults.filter(result => activeFilters.statuses.includes(result.status));
    }

    setFilteredResults(currentResults);
  }, [results, activeFilters]);

  const handleFilterChange = (filterType: keyof typeof activeFilters, value: string | number | string[]) => {
    setActiveFilters(prevFilters => {
      const newFilters = { ...prevFilters };
      if (Array.isArray(value)) {
        newFilters[filterType] = value;
      } else {
        const currentValues = newFilters[filterType] as (string | number)[];
        if (currentValues.includes(value)) {
          newFilters[filterType] = currentValues.filter(item => item !== value);
        } else {
          newFilters[filterType] = [...currentValues, value];
        }
      }
      return newFilters;
    });
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6">Search Results for "{query}"</h1>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-1">
          <FilterPanel
            filters={mockFilters}
            activeFilters={activeFilters}
            onFilterChange={handleFilterChange}
          />
        </div>
        <div className="md:col-span-3">
          {filteredResults.length > 0 ? (
            filteredResults.map(result => (
              <SearchResultItem key={result.id} result={result} />
            ))
          ) : (
            <p className="text-gray-600">No results found for your query and selected filters.</p>
          )}
        </div>
      </div>
    </div>
  );
}

/*
 * Research Sources:
 *
 * HOLC Guide to Legislative Drafting:
 * - https://www.house.gov/legislative-counsel/guide-to-legislative-drafting
 *
 * United States Code (U.S.C.):
 * - https://uscode.house.gov/
 *
 * Statutes at Large:
 * - https://www.govinfo.gov/content/collection/statutesatlarge/
 *
 * Congress.gov:
 * - https://www.congress.gov/
 *
 * Government Publishing Office (GPO) - GovInfo:
 * - https://www.govinfo.gov/
 *
 * House Legislative Counsel's Manual on Drafting Style (mentioned in guide)
 * Lawrence E. Filson and Sandra L. Strokoff, The Legislative Drafter's Desk Reference, 2nd ed. (mentioned in guide)
 * Tobias A. Dorsey, Legislative Drafter's Deskbook: A Practical Guide (mentioned in guide)
 * Bryan A. Garner and Joseph Kimble, Essentials for Drafting Clear Legal Rules (mentioned in guide)
 */