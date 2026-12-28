
import React from 'react';
import type { ApiResult } from '../types';
import { CheckCircleIcon, ExclamationTriangleIcon, LoadingSpinnerIcon, RocketIcon } from './icons';

interface ResultDisplayProps {
    result: ApiResult | null;
    isLoading: boolean;
}

const StatusBadge: React.FC<{ success: boolean; status: number }> = ({ success, status }) => {
    const bgColor = success ? 'bg-green-900/70' : 'bg-red-900/70';
    const textColor = success ? 'text-green-300' : 'text-red-300';
    const Icon = success ? CheckCircleIcon : ExclamationTriangleIcon;

    return (
        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${bgColor} ${textColor}`}>
            <Icon className="h-4 w-4" />
            <span>Status: {status}</span>
        </div>
    );
};

export const ResultDisplay: React.FC<ResultDisplayProps> = ({ result, isLoading }) => {
    const renderContent = () => {
        if (isLoading) {
            return (
                <div className="flex flex-col items-center justify-center h-full text-slate-400">
                    <LoadingSpinnerIcon className="h-12 w-12 animate-spin text-cyan-500" />
                    <p className="mt-4 text-lg">Awaiting response...</p>
                </div>
            );
        }

        if (!result) {
            return (
                <div className="flex flex-col items-center justify-center h-full text-slate-500">
                    <RocketIcon className="h-16 w-16 text-slate-600" />
                    <p className="mt-4 text-lg font-medium">Ready for liftoff!</p>
                    <p className="text-slate-400">Your API call results will appear here.</p>
                </div>
            );
        }

        return (
            <div className="space-y-4">
                <div className="flex justify-between items-start">
                    <h3 className={`text-lg font-bold ${result.success ? 'text-green-400' : 'text-red-400'}`}>
                        {result.success ? 'Success' : 'Error'}
                    </h3>
                    <StatusBadge success={result.success} status={result.status} />
                </div>
                <p className="text-slate-300 text-sm">{result.message}</p>
                {result.data && (
                     <div>
                        <h4 className="text-sm font-semibold text-slate-400 mb-2">Response Data:</h4>
                        <pre className="bg-slate-950/70 text-cyan-300 text-xs p-4 rounded-md overflow-x-auto border border-slate-700">
                            <code>{JSON.stringify(result.data, null, 2)}</code>
                        </pre>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="bg-slate-800 p-6 rounded-xl shadow-lg border border-slate-700 min-h-[500px] lg:min-h-0 flex flex-col">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3 flex-shrink-0">
                <span className="bg-cyan-900/50 text-cyan-400 text-sm font-mono py-1 px-2 rounded">2</span>
                <span>API Response</span>
            </h2>
            <div className="flex-grow overflow-auto p-1 -m-1">
                {renderContent()}
            </div>
        </div>
    );
};
