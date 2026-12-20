import { apiClient } from './api';
import { API_ENDPOINTS, USE_MOCK_API } from './config';
import { mockAdapter } from './mockAdapter';
import type { CustomerSummary } from '../types';

export const customersService = {
  async list(): Promise<CustomerSummary[]> {
    if (USE_MOCK_API) {
      return mockAdapter.listCustomers();
    }
    const { data } = await apiClient.get<CustomerSummary[]>(API_ENDPOINTS.customers);
    return data;
  },
};
