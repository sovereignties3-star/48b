import React, { useState, useCallback } from 'react';
import { Header } from './components/Header';
import { ApiForm } from './components/ApiForm';
import { ResultDisplay } from './components/ResultDisplay';
import { PaymentOrchestrator } from './components/PaymentOrchestrator';
import { makeApiRequest } from './services/treasuryService';
import { generateMtRequestFromPayment } from './services/geminiService';
import type { ApiResult } from './types';
import { MODERN_TREASURY_ENDPOINTS } from './constants';

const App: React.FC = () => {
    // Existing State
    const [organizationId, setOrganizationId] = useState<string>('my-org-123');
    const [resourceType, setResourceType] = useState<string>(Object.keys(MODERN_TREASURY_ENDPOINTS)[0]);
    const [jsonData, setJsonData] = useState<string>('{}');
    const [result, setResult] = useState<ApiResult | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [jsonError, setJsonError] = useState<string | null>(null);

    // New State for AI Orchestrator
    const [isGenerating, setIsGenerating] = useState<boolean>(false);
    const [generationError, setGenerationError] = useState<string | null>(null);

    const handleJsonChange = (data: string) => {
        setJsonData(data);
        try {
            JSON.parse(data);
            setJsonError(null);
        } catch (e) {
            setJsonError('Invalid JSON format.');
        }
    };

    // New handler for the orchestrator
    const handleGenerateRequest = useCallback(async (amount: number, currency: string, description: string) => {
        setIsGenerating(true);
        setGenerationError(null);
        setResult(null); // Clear previous results
        try {
            const { resourceType: newResourceType, jsonData: newJsonData } = await generateMtRequestFromPayment(amount, currency, description);
            setResourceType(newResourceType);
            const formattedJson = JSON.stringify(newJsonData, null, 2);
            setJsonData(formattedJson);
            setJsonError(null);
        } catch (e) {
            if (e instanceof Error) {
                setGenerationError(e.message);
            } else {
                setGenerationError('An unknown error occurred during AI generation.');
            }
        } finally {
            setIsGenerating(false);
        }
    }, []);

    const handleSubmit = useCallback(async () => {
        if (jsonError) {
            return;
        }
        setIsLoading(true);
        setResult(null);
        
        try {
            const parsedData = JSON.parse(jsonData);
            const apiResponse = await makeApiRequest(organizationId, resourceType, parsedData);
            setResult(apiResponse);
        } catch (e) {
            if (e instanceof Error) {
                setResult({
                    success: false,
                    status: 400,
                    message: `Request failed: ${e.message}`,
                    data: null
                });
            } else {
                 setResult({
                    success: false,
                    status: 500,
                    message: `An unknown error occurred.`,
                    data: null
                });
            }
        } finally {
            setIsLoading(false);
        }
    }, [organizationId, resourceType, jsonData, jsonError]);

    return (
        <div className="min-h-screen bg-slate-900 font-sans p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
                <Header />
                <main className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="flex flex-col gap-8">
                        <PaymentOrchestrator
                            onGenerate={handleGenerateRequest}
                            isLoading={isGenerating}
                            error={generationError}
                        />
                        <ApiForm
                            organizationId={organizationId}
                            setOrganizationId={setOrganizationId}
                            resourceType={resourceType}
                            setResourceType={setResourceType}
                            jsonData={jsonData}
                            handleJsonChange={handleJsonChange}
                            handleSubmit={handleSubmit}
                            isLoading={isLoading}
                            jsonError={jsonError}
                        />
                    </div>
                    <ResultDisplay result={result} isLoading={isLoading || isGenerating} />
                </main>
            </div>
        </div>
    );
};

export default App;