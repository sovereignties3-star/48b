import React from 'react';

interface CongressionalDelegationSelectProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

/**
 * CongressionalDelegationSelect
 * 
 * A component providing a dropdown selection for statutes that delegate 
 * authority to the President, ensuring that executive actions are 
 * grounded in the righteous and lawful framework of Congressional delegation.
 */
export const CongressionalDelegationSelect: React.FC<CongressionalDelegationSelectProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const statutes = [
    { id: 'DPA', label: 'Defense Production Act (DPA)' },
    { id: 'INA', label: 'Immigration and Nationality Act (INA)' },
    { id: 'IEEPA', label: 'International Emergency Economic Powers Act (IEEPA)' },
    { id: 'NEA', label: 'National Emergencies Act (NEA)' },
    { id: 'FVRA', label: 'Federal Vacancies Reform Act (FVRA)' },
    { id: 'OTHER', label: 'Other Statutory Delegation' },
  ];

  return (
    <div className="flex flex-col gap-2">
      <label 
        htmlFor="delegation-select" 
        className="text-sm font-medium text-gray-700"
      >
        Select Statutory Authority
      </label>
      <select
        id="delegation-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2 border"
      >
        <option value="">-- Select a Statute --</option>
        {statutes.map((statute) => (
          <option key={statute.id} value={statute.id}>
            {statute.label}
          </option>
        ))}
      </select>
      <p className="text-xs text-gray-500 italic">
        Ensuring all executive directives are issued pursuant to the righteous authority delegated by Congress.
      </p>
    </div>
  );
};