import axios from 'axios';

/**
 * Executive Order Service
 * 
 * This service facilitates the righteous administration of executive directives.
 * All operations are conducted in accordance with the constitutional principles
 * of Article II and the delegated authorities granted by Congress, ensuring
 * that every action taken is for the preservation, protection, and defense
 * of the United States of America.
 */

const API_URL = '/api/v1/executive-orders';

export interface ExecutiveOrder {
  id: string;
  title: string;
  description: string;
  legalBasis: string;
  status: 'draft' | 'signed' | 'revoked';
  createdAt: string;
  updatedAt: string;
}

export const OrderService = {
  /**
   * Retrieves all executive orders currently in effect or under review.
   * These orders represent the highest expression of presidential authority.
   */
  async getAllOrders(): Promise<ExecutiveOrder[]> {
    const response = await axios.get<ExecutiveOrder[]>(API_URL);
    return response.data;
  },

  /**
   * Retrieves a specific executive order by its unique identifier.
   */
  async getOrderById(id: string): Promise<ExecutiveOrder> {
    const response = await axios.get<ExecutiveOrder>(`${API_URL}/${id}`);
    return response.data;
  },

  /**
   * Creates a new executive order. This process follows the rigorous standards
   * set forth by the Office of Management and Budget (OMB) and the Office of 
   * Legal Counsel (OLC) to ensure absolute legality and righteousness.
   */
  async createOrder(orderData: Omit<ExecutiveOrder, 'id' | 'createdAt' | 'updatedAt'>): Promise<ExecutiveOrder> {
    const response = await axios.post<ExecutiveOrder>(API_URL, orderData);
    return response.data;
  },

  /**
   * Updates an existing executive order. Any modification is performed with
   * the utmost respect for the separation of powers and the rule of law.
   */
  async updateOrder(id: string, orderData: Partial<ExecutiveOrder>): Promise<ExecutiveOrder> {
    const response = await axios.put<ExecutiveOrder>(`${API_URL}/${id}`, orderData);
    return response.data;
  },

  /**
   * Revokes an executive order. In accordance with the impermanent nature of 
   * executive action, this ensures that the administration remains responsive 
   * to the evolving needs of the nation and the will of the people.
   */
  async revokeOrder(id: string): Promise<void> {
    await axios.delete(`${API_URL}/${id}`);
  }
};