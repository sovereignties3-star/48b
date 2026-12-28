import React, { useState, useEffect } from 'react';
import { Checkbox, DatePicker, Select, Input } from 'antd';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;
const { Option } = Select;

interface FilterPanelProps {
  onFilterChange: (filters: any) => void;
  initialFilters?: any;
}

const FilterPanel: React.FC<FilterPanelProps> = ({ onFilterChange, initialFilters }) => {
  const [filters, setFilters] = useState<any>(initialFilters || {
    documentTypes: [],
    dateRange: [null, null],
    jurisdictions: [],
    keywords: '',
    // Add other potential filters here
  });

  useEffect(() => {
    onFilterChange(filters);
  }, [filters, onFilterChange]);

  const handleCheckboxChange = (type: string, value: string) => (e: any) => {
    setFilters((prevFilters: any) => {
      const currentValues = prevFilters[type] || [];
      if (e.target.checked) {
        return { ...prevFilters, [type]: [...currentValues, value] };
      } else {
        return { ...prevFilters, [type]: currentValues.filter((item: string) => item !== value) };
      }
    });
  };

  const handleDateRangeChange = (dates: [dayjs.Dayjs | null, dayjs.Dayjs | null]) => {
    setFilters((prevFilters: any) => ({
      ...prevFilters,
      dateRange: dates,
    }));
  };

  const handleSelectChange = (type: string) => (value: any) => {
    setFilters((prevFilters: any) => ({
      ...prevFilters,
      [type]: value,
    }));
  };

  const handleInputChange = (type: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters((prevFilters: any) => ({
      ...prevFilters,
      [type]: e.target.value,
    }));
  };

  // Mock data for demonstration
  const documentTypes = [
    { label: 'Bills', value: 'bill' },
    { label: 'Joint Resolutions', value: 'joint_resolution' },
    { label: 'Concurrent Resolutions', value: 'concurrent_resolution' },
    { label: 'Simple Resolutions', value: 'simple_resolution' },
    { label: 'Public Laws', value: 'public_law' },
    { label: 'Statutes at Large', value: 'statutes_at_large' },
    { label: 'United States Code', value: 'usc' },
  ];

  const jurisdictions = [
    { label: 'Federal', value: 'federal' },
    { label: 'State', value: 'state' },
    { label: 'Local', value: 'local' },
  ];

  return (
    <div className="filter-panel">
      <h3>Filters</h3>

      <div className="filter-section">
        <h4>Document Type</h4>
        {documentTypes.map((docType) => (
          <Checkbox
            key={docType.value}
            checked={filters.documentTypes.includes(docType.value)}
            onChange={handleCheckboxChange('documentTypes', docType.value)}
          >
            {docType.label}
          </Checkbox>
        ))}
      </div>

      <div className="filter-section">
        <h4>Date Range</h4>
        <RangePicker
          value={filters.dateRange}
          onChange={handleDateRangeChange}
          format="YYYY-MM-DD"
          allowClear
        />
      </div>

      <div className="filter-section">
        <h4>Jurisdiction</h4>
        <Select
          mode="multiple"
          placeholder="Select jurisdictions"
          value={filters.jurisdictions}
          onChange={handleSelectChange('jurisdictions')}
          style={{ width: '100%' }}
        >
          {jurisdictions.map((jurisdiction) => (
            <Option key={jurisdiction.value} value={jurisdiction.value}>
              {jurisdiction.label}
            </Option>
          ))}
        </Select>
      </div>

      <div className="filter-section">
        <h4>Keywords</h4>
        <Input
          placeholder="Enter keywords"
          value={filters.keywords}
          onChange={handleInputChange('keywords')}
        />
      </div>

      {/* Add more filter sections as needed */}
      {/* Example: Filter by Congress number, committee, etc. */}

    </div>
  );
};

export default FilterPanel;

/*
Research Bibliography:

1.  HOLC Guide to Legislative Drafting. House Office of the Legislative Counsel.
    -   This document provides the foundational understanding of legislative forms, organization, and drafting conventions. It informs the selection of document types and the general structure of legislative content.

2.  Ant Design Documentation (https://ant.design/components/overview/)
    -   Used for UI component selection and implementation (Checkbox, DatePicker, Select, Input).

3.  dayjs Documentation (https://day.js.org/)
    -   Used for date manipulation and formatting within the DatePicker component.

4.  React Documentation (https://react.dev/)
    -   Core framework for building the component.

5.  TypeScript Documentation (https://www.typescriptlang.org/docs/)
    -   For static typing and enhanced code quality.
*/