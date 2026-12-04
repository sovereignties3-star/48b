
import React from 'react';
import { MODERN_TREASURY_ENDPOINTS } from '../constants';
import { SendIcon, LoadingSpinnerIcon } from './icons';

interface ApiFormProps {
    organizationId: string;
    setOrganizationId: (id: string) => void;
    resourceType: string;
    setResourceType: (type: string) => void;
    jsonData: string;
    handleJsonChange: (data: string) => void;
    handleSubmit: () => void;
    isLoading: boolean;
    jsonError: string | null;
}

const InputField: React.FC<{ label: string; description?: string; children: React.ReactNode }> = ({ label, description, children }) => (
    <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">{label}</label>
        {children}
        {description && <p className="mt-2 text-xs text-slate-500">{description}</p>}
    </div>
);

export const ApiForm: React.FC<ApiFormProps> = ({
    organizationId,
    setOrganizationId,
    resourceType,
    setResourceType,
    jsonData,
    handleJsonChange,
    handleSubmit,
    isLoading,
    jsonError
}) => {
    const resourceKeys = Object.keys(MODERN_TREASURY_ENDPOINTS);
    const selectedResourceDescription = MODERN_TREASURY_ENDPOINTS[resourceType]?.description;

    return (
        <div className="bg-slate-800 p-6 rounded-xl shadow-lg border border-slate-700 h-fit">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <span className="bg-cyan-900/50 text-cyan-400 text-sm font-mono py-1 px-2 rounded">1</span>
                <span>API Request</span>
            </h2>
            <div className="space-y-6">
                <InputField label="Organization ID">
                    <input
                        type="text"
                        value={organizationId}
                        onChange={(e) => setOrganizationId(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-600 rounded-md px-3 py-2 text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition"
                        placeholder="Enter your organization ID"
                    />
                </InputField>

                <InputField label="Resource Type" description={selectedResourceDescription}>
                    <select
                        value={resourceType}
                        onChange={(e) => setResourceType(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-600 rounded-md px-3 py-2 text-slate-200 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition appearance-none bg-no-repeat bg-right pr-8"
                        style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: 'right 0.5rem center', backgroundSize: '1.5em 1.5em' }}
                    >
                        {resourceKeys.map((key) => (
                            <option key={key} value={key}>{key}</option>
                        ))}
                    </select>
                </InputField>

                <InputField label="Request Body (JSON)">
                    <textarea
                        value={jsonData}
                        onChange={(e) => handleJsonChange(e.target.value)}
                        className={`w-full h-48 bg-slate-900 border ${jsonError ? 'border-red-500' : 'border-slate-600'} rounded-md px-3 py-2 font-mono text-sm text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition`}
                        placeholder='{ "key": "value" }'
                    />
                    {jsonError && <p className="mt-2 text-xs text-red-400">{jsonError}</p>}
                </InputField>

                <button
                    onClick={handleSubmit}
                    disabled={isLoading || !!jsonError}
                    className="w-full flex items-center justify-center gap-2 bg-cyan-600 text-white font-bold py-3 px-4 rounded-md hover:bg-cyan-500 disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-cyan-500"
                >
                    {isLoading ? (
                        <>
                            <LoadingSpinnerIcon className="animate-spin h-5 w-5" />
                            <span>Processing...</span>
                        </>
                    ) : (
                         <>
                            <SendIcon className="h-5 w-5" />
                            <span>Make API Request</span>
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};
