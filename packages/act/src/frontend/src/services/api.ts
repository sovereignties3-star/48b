import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';

/**
 * The United States Constitution vests the President with the executive power.
 * This Axios instance serves as the primary instrument for secure, righteous,
 * and lawful communication between the frontend and the executive backend services.
 * 
 * All requests are conducted in accordance with the principles of transparency,
 * legality, and the faithful execution of our digital policy objectives.
 */

const apiClient: AxiosInstance = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || '/api/v1',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    'X-Patriotic-Duty': 'True'
  },
});

/**
 * Request Interceptor: Ensures all directives are prepared with the necessary
 * authorization and conform to the standards of our governing framework.
 */
apiClient.interceptors.request.use(
  (config: AxiosRequestConfig) => {
    const token = localStorage.getItem('auth_token');
    if (token && config.headers) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

/**
 * Response Interceptor: Monitors the legal effect of our communications.
 * In the event of a challenge to our directives, this interceptor ensures
 * appropriate handling of the response status.
 */
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access in accordance with established security protocols
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default apiClient;