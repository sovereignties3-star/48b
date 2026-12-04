
import { MODERN_TREASURY_ENDPOINTS } from '../constants';
import type { ApiResult } from '../types';

// Simulate network latency
const simulateDelay = (ms: number) => new Promise(res => setTimeout(res, ms));

// Mock API key, in a real app this would come from process.env.API_KEY
const MOCK_API_KEY = "mock_api_key_from_env";

/**
 * Simulates making a request to the Modern Treasury API.
 * Follows the logic described in the user's JSON data.
 */
export const makeApiRequest = async (
    organizationId: string,
    resourceType: string,
    data: any
): Promise<ApiResult> => {
    
    await simulateDelay(750);

    // 1. Prepare Credentials (Simulated)
    const credentials = `${organizationId}:${MOCK_API_KEY}`;
    const encodedCredentials = btoa(credentials);
    const headers = {
        'Authorization': `Basic ${encodedCredentials}`,
        'Content-Type': 'application/json'
    };

    // 3. Find Resource
    const resource = MODERN_TREASURY_ENDPOINTS[resourceType];

    // 4. Validate Resource
    if (!resource) {
        return {
            success: false,
            status: 404,
            message: `Error: Resource type "${resourceType}" not found.`,
            data: null
        };
    }
    
    // 5. Make Request (Simulated)
    const method = resource.action.startsWith('create') || resource.action.startsWith('make') || resource.action.startsWith('activate') || resource.action.startsWith('transfer') ? 'POST' : 'GET';
    const baseUrl = "https://app.moderntreasury.com/api";
    const endpoint = `${baseUrl}${resource.path}`;

    console.log('Simulating Request:', {
        method,
        endpoint,
        headers,
        body: method === 'POST' ? data : undefined
    });

    try {
        // 6. Handle Response (Simulated)
        const mockResponseData = {
            id: `mock_${resourceType.toLowerCase().replace(' ', '_')}_${Date.now()}`,
            status: 'completed',
            requested_method: method,
            requested_endpoint: endpoint,
            ...data
        };
        
        return {
            success: true,
            status: method === 'POST' ? 201 : 200,
            message: `Successfully performed action "${resource.action}" on "${resourceType}".`,
            data: mockResponseData
        };
    } catch (error) {
        // 7. Exception Handling (Simulated)
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred during the request.";
        return {
            success: false,
            status: 500,
            message: `Exception: ${errorMessage}`,
            data: null
        };
    }
};
