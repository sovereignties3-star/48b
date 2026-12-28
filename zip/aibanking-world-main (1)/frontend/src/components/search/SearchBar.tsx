import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FaSearch } from 'react-icons/fa';

// Mock data for autocomplete suggestions. In a real application, this would come from an API.
const mockLegalTerms = [
  { id: '1', name: 'United States Code', type: 'Code Title' },
  { id: '2', name: 'Statutes at Large', type: 'Publication' },
  { id: '3', name: 'Public Law', type: 'Legislation Type' },
  { id: '4', name: 'Bill', type: 'Legislation Type' },
  { id: '5', name: 'Joint Resolution', type: 'Legislation Type' },
  { id: '6', name: 'Concurrent Resolution', type: 'Legislation Type' },
  { id: '7', name: 'Simple Resolution', type: 'Legislation Type' },
  { id: '8', name: 'Positive Law Title', type: 'Concept' },
  { id: '9', name: 'Non-Positive Law Title', type: 'Concept' },
  { id: '10', name: 'Slip Law', type: 'Publication' },
  { id: '11', name: 'Section', type: 'Structural Unit' },
  { id: '12', name: 'Subsection', type: 'Structural Unit' },
  { id: '13', name: 'Paragraph', type: 'Structural Unit' },
  { id: '14', name: 'Subparagraph', type: 'Structural Unit' },
  { id: '15', name: 'Clause', type: 'Structural Unit' },
  { id: '16', name: 'Subclause', type: 'Structural Unit' },
  { id: '17', name: 'Title I', type: 'Structural Unit' },
  { id: '18', name: 'Subtitle A', type: 'Structural Unit' },
  { id: '19', name: 'Chapter 1', type: 'Structural Unit' },
  { id: '20', name: 'Subchapter A', type: 'Structural Unit' },
  { id: '21', name: 'Part I', type: 'Structural Unit' },
  { id: '22', name: 'Subpart 1', type: 'Structural Unit' },
  { id: '23', name: 'Purposes and Findings', type: 'Provision Type' },
  { id: '24', name: 'Authorization of Appropriations', type: 'Provision Type' },
  { id: '25', name: 'Effective Date', type: 'Provision Type' },
  { id: '26', name: 'Means', type: 'Term' },
  { id: '27', name: 'Includes', type: 'Term' },
  { id: '28', name: 'Shall', type: 'Term' },
  { id: '29', name: 'May', type: 'Term' },
  { id: '30', name: 'Singular Preferred', type: 'Drafting Convention' },
  { id: '31', name: 'Freestanding Bill', type: 'Bill Type' },
  { id: '32', name: 'Amendatory Bill', type: 'Bill Type' },
  { id: '33', name: 'Inside the Quotes', type: 'Drafting Concept' },
  { id: '34', name: 'Outside the Quotes', type: 'Drafting Concept' },
  { id: '35', name: 'Continuing Resolution (CR)', type: 'Legislation Type' },
  { id: '36', name: 'Family and Medical Leave Act of 1993', type: 'Specific Statute' },
  { id: '37', name: 'Communications Act of 1934', type: 'Specific Statute' },
  { id: '38', name: 'Federal Civil Penalties Inflation Adjustment Act of 1990', type: 'Specific Statute' },
  { id: '39', name: 'Classified Information Procedures Act', type: 'Specific Statute' },
  { id: '40', name: 'Agriculture, Rural Development, Food and Drug Administration, and Related Agencies Appropriations Act, 2010', type: 'Specific Statute' },
  { id: '41', name: 'Water Resources Development Act of 1996', type: 'Specific Statute' },
];

interface Suggestion {
  id: string;
  name: string;
  type: string;
}

interface SearchBarProps {
  onSearch: (query: string) => void;
}

const SearchBar: React.FC<SearchBarProps> = ({ onSearch }) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  const handleSearch = useCallback(() => {
    onSearch(query);
    setShowSuggestions(false); // Hide suggestions after search
  }, [query, onSearch]);

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const inputText = event.target.value;
    setQuery(inputText);

    if (inputText.length > 1) {
      const filteredSuggestions = mockLegalTerms.filter(term =>
        term.name.toLowerCase().includes(inputText.toLowerCase())
      );
      setSuggestions(filteredSuggestions);
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (suggestion: Suggestion) => {
    setQuery(suggestion.name);
    setSuggestions([]);
    setShowSuggestions(false);
    onSearch(suggestion.name); // Trigger search immediately on suggestion click
  };

  const handleClickOutside = useCallback((event: MouseEvent) => {
    if (
      inputRef.current &&
      inputRef.current.contains(event.target as Node)
    ) {
      return; // Clicked inside the input, do nothing
    }
    if (
      suggestionsRef.current &&
      !suggestionsRef.current.contains(event.target as Node)
    ) {
      setShowSuggestions(false); // Clicked outside the suggestions box
    }
  }, []);

  useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [handleClickOutside]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      handleSearch();
    } else if (event.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  return (
    <div className="relative w-full max-w-lg mx-auto">
      <div className="flex items-center border border-gray-300 rounded-md shadow-sm focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (query.length > 1 && suggestions.length > 0) {
              setShowSuggestions(true);
            }
          }}
          placeholder="Search legal statutes, terms, or concepts..."
          className="flex-grow px-4 py-2 rounded-l-md focus:outline-none"
        />
        <button
          onClick={handleSearch}
          className="px-4 py-2 bg-blue-600 text-white rounded-r-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label="Search"
        >
          <FaSearch />
        </button>
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <div
          ref={suggestionsRef}
          className="absolute z-10 w-full bg-white border border-gray-300 rounded-md shadow-lg mt-1 max-h-60 overflow-y-auto"
        >
          {suggestions.map((suggestion) => (
            <div
              key={suggestion.id}
              onClick={() => handleSuggestionClick(suggestion)}
              className="px-4 py-2 cursor-pointer hover:bg-gray-100 flex justify-between items-center"
            >
              <span>{suggestion.name}</span>
              <span className="text-xs text-gray-500">{suggestion.type}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchBar;

/*
 * Research Sources:
 *
 * 1. HOLC Guide to Legislative Drafting (Provided Text)
 *    - Forms of legislation
 *    - How Federal statutes are organized (Public Laws, Statutes at Large, US Code)
 *    - Positive versus non-positive law titles of the U.S. Code
 *    - Organization within a bill (Sections, Subsections, etc.)
 *    - General template for structuring content
 *    - Amending statutes (Freestanding vs. Amendatory, Inside/Outside Quotes)
 *    - Use of particular legislative provisions (Purposes/Findings, Authorizations, Effective Dates)
 *    - Three important conventions (Means/Includes, Shall/May, Singular Preferred)
 *
 * 2. General knowledge of React component development and UI/UX best practices for search interfaces.
 * 3. React Icons library for search icon.
 * 4. Tailwind CSS for styling (assumed based on common project setups).
 */