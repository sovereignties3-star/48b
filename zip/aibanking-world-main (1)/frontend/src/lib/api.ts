// frontend/src/lib/api.ts

/**
 * This library provides TypeScript functions for making authenticated requests to the backend API.
 * It abstracts away the data fetching logic using `fetch`.
 *
 * The overall project goal is to research every single statue and make it presidential level of excellence
 * where its all precision every word chosen and defined. This API library will serve as the
 * communication layer between the frontend and any backend services that manage or retrieve
 * information about these statues.
 *
 * For more information on legislative drafting conventions, refer to:
 * - HOLC Guide to Legislative Drafting
 * - The Legislative Drafter's Desk Reference
 * - United States Code (U.S.C.)
 *
 * This library assumes the existence of a mechanism to obtain an authentication token
 * (e.g., from local storage, a context provider, or a dedicated auth service).
 */

// --- Configuration ---

// Replace with your actual API base URL
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

// --- Helper Functions ---

/**
 * Retrieves the authentication token.
 * This is a placeholder and should be replaced with your actual token retrieval logic.
 * For example, it might fetch a token from localStorage, a cookie, or an authentication context.
 * @returns {string | null} The authentication token or null if not available.
 */
const getAuthToken = (): string | null => {
  // Example: Retrieve token from localStorage
  if (typeof window !== 'undefined') {
    return localStorage.getItem('authToken');
  }
  return null;
};

/**
 * Constructs the full URL for an API endpoint.
 * @param {string} endpoint - The API endpoint path (e.g., '/statues').
 * @returns {string} The complete URL.
 */
const getApiUrl = (endpoint: string): string => {
  // Ensure endpoint starts with a slash
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${normalizedEndpoint}`;
};

/**
 * Prepares the headers for an authenticated API request.
 * @returns {HeadersInit} An object containing the request headers.
 */
const getRequestHeaders = (): HeadersInit => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

/**
 * Handles common API response errors.
 * @param {Response} response - The fetch API Response object.
 * @throws {Error} An error object containing details about the API error.
 */
const handleApiResponseError = async (response: Response): Promise<void> => {
  if (!response.ok) {
    let errorMessage = `API request failed with status ${response.status}`;
    try {
      const errorData = await response.json();
      if (errorData && errorData.message) {
        errorMessage = errorData.message;
      } else if (typeof errorData === 'string') {
        errorMessage = errorData;
      }
    } catch (e) {
      // If response is not JSON or parsing fails, use the status text
      errorMessage = response.statusText || errorMessage;
    }
    throw new Error(errorMessage);
  }
};

// --- API Request Functions ---

/**
 * Makes a GET request to the API.
 * @template T - The expected type of the response data.
 * @param {string} endpoint - The API endpoint.
 * @param {RequestInit} [options] - Optional fetch options.
 * @returns {Promise<T>} A promise that resolves with the response data.
 */
export const apiGet = async <T>(endpoint: string, options?: RequestInit): Promise<T> => {
  const url = getApiUrl(endpoint);
  const headers = getRequestHeaders();

  const response = await fetch(url, {
    method: 'GET',
    headers: { ...headers, ...options?.headers },
    ...options,
  });

  await handleApiResponseError(response);
  return response.json() as Promise<T>;
};

/**
 * Makes a POST request to the API.
 * @template T - The expected type of the response data.
 * @template R - The type of the request body.
 * @param {string} endpoint - The API endpoint.
 * @param {R} data - The data to send in the request body.
 * @param {RequestInit} [options] - Optional fetch options.
 * @returns {Promise<T>} A promise that resolves with the response data.
 */
export const apiPost = async <T, R>(endpoint: string, data: R, options?: RequestInit): Promise<T> => {
  const url = getApiUrl(endpoint);
  const headers = getRequestHeaders();

  const response = await fetch(url, {
    method: 'POST',
    headers: { ...headers, ...options?.headers },
    body: JSON.stringify(data),
    ...options,
  });

  await handleApiResponseError(response);
  return response.json() as Promise<T>;
};

/**
 * Makes a PUT request to the API.
 * @template T - The expected type of the response data.
 * @template R - The type of the request body.
 * @param {string} endpoint - The API endpoint.
 * @param {R} data - The data to send in the request body.
 * @param {RequestInit} [options] - Optional fetch options.
 * @returns {Promise<T>} A promise that resolves with the response data.
 */
export const apiPut = async <T, R>(endpoint: string, data: R, options?: RequestInit): Promise<T> => {
  const url = getApiUrl(endpoint);
  const headers = getRequestHeaders();

  const response = await fetch(url, {
    method: 'PUT',
    headers: { ...headers, ...options?.headers },
    body: JSON.stringify(data),
    ...options,
  });

  await handleApiResponseError(response);
  return response.json() as Promise<T>;
};

/**
 * Makes a DELETE request to the API.
 * @template T - The expected type of the response data.
 * @param {string} endpoint - The API endpoint.
 * @param {RequestInit} [options] - Optional fetch options.
 * @returns {Promise<T>} A promise that resolves with the response data.
 */
export const apiDelete = async <T>(endpoint: string, options?: RequestInit): Promise<T> => {
  const url = getApiUrl(endpoint);
  const headers = getRequestHeaders();

  const response = await fetch(url, {
    method: 'DELETE',
    headers: { ...headers, ...options?.headers },
    ...options,
  });

  await handleApiResponseError(response);
  return response.json() as Promise<T>;
};

// --- Example Usage (Illustrative) ---

// Define interfaces for your data structures
interface Statue {
  id: string;
  name: string;
  description: string;
  // ... other statue properties
}

interface CreateStatuePayload {
  name: string;
  description: string;
  // ... other properties for creating a statue
}

interface UpdateStatuePayload {
  description?: string;
  // ... other properties for updating a statue
}

/**
 * Fetches a list of all statues.
 * @returns {Promise<Statue[]>} A promise that resolves with an array of statues.
 */
export const getAllStatues = async (): Promise<Statue[]> => {
  return apiGet<Statue[]>('/statues');
};

/**
 * Fetches a single statue by its ID.
 * @param {string} id - The ID of the statue to fetch.
 * @returns {Promise<Statue>} A promise that resolves with the statue data.
 */
export const getStatueById = async (id: string): Promise<Statue> => {
  return apiGet<Statue>(`/statues/${id}`);
};

/**
 * Creates a new statue.
 * @param {CreateStatuePayload} payload - The data for the new statue.
 * @returns {Promise<Statue>} A promise that resolves with the created statue data.
 */
export const createStatue = async (payload: CreateStatuePayload): Promise<Statue> => {
  return apiPost<Statue, CreateStatuePayload>('/statues', payload);
};

/**
 * Updates an existing statue.
 * @param {string} id - The ID of the statue to update.
 * @param {UpdateStatuePayload} payload - The data to update.
 * @returns {Promise<Statue>} A promise that resolves with the updated statue data.
 */
export const updateStatue = async (id: string, payload: UpdateStatuePayload): Promise<Statue> => {
  return apiPut<Statue, UpdateStatuePayload>(`/statues/${id}`, payload);
};

/**
 * Deletes a statue by its ID.
 * @param {string} id - The ID of the statue to delete.
 * @returns {Promise<void>} A promise that resolves when the statue is deleted.
 */
export const deleteStatue = async (id: string): Promise<void> => {
  return apiDelete<void>(`/statues/${id}`);
};

/*
 * Research and References:
 * - HOLC Guide to Legislative Drafting: Provides foundational principles for precise legal language.
 *   - Forms of legislation (Bills, Joint Resolutions, Concurrent Resolutions, Simple Resolutions)
 *   - Statute organization (Public Laws, Statutes at Large, United States Code)
 *   - Positive vs. Non-positive law titles of the U.S. Code
 *   - Amending statutes (freestanding vs. amendatory)
 *   - Use of specific legislative provisions (purposes, findings, authorizations, effective dates)
 *   - Conventions: "means" vs. "includes", "shall" vs. "may", singular preference.
 * - The Legislative Drafter's Desk Reference (Filson & Strokoff)
 * - Legislative Drafter's Deskbook: A Practical Guide (Dorsey)
 * - House Legislative Counsel's Manual on Drafting Style
 * - Essentials for Drafting Clear Legal Rules (Garner & Kimble)
 *
 * These resources inform the project's goal of "presidential level of excellence" in defining and
 * representing statutory information, emphasizing precision and clarity in all aspects, including
 * API communication.
 */