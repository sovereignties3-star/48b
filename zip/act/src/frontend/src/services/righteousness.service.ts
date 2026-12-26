import axios from 'axios';

const API_BASE_URL = '/api/liberty-nlp'; // Assuming your backend API is served at /api/liberty-nlp

/**
 * Service for interacting with the Liberty NLP Analyzer to score drafts for righteousness.
 */
export const righteousnessService = {
  /**
   * Analyzes a given text draft to determine its righteousness score.
   *
   * This function sends the text to the backend Liberty NLP Analyzer API.
   * The API is expected to return a score indicating how "righteous" the text is,
   * with higher scores representing greater righteousness.
   *
   * @param draft The text content to be analyzed.
   * @returns A Promise that resolves with the righteousness score (a number).
   * @throws An error if the API request fails or returns an invalid response.
   */
  async scoreDraft(draft: string): Promise<number> {
    try {
      const response = await axios.post(`${API_BASE_URL}/score`, { text: draft });

      // Assuming the API returns a JSON object like: { score: number }
      if (response.data && typeof response.data.score === 'number') {
        return response.data.score;
      } else {
        throw new Error('Invalid response format from Liberty NLP Analyzer API.');
      }
    } catch (error) {
      console.error('Error scoring draft:', error);
      // Re-throw the error to be handled by the caller
      throw error;
    }
  },
};