import { apiClient } from './api';
import { API_ENDPOINTS, USE_MOCK_API } from './config';
import { mapCustomerFromApi } from './mappers';
import { mockAdapter } from './mockAdapter';
import type { CustomerSummary } from '../types';
import type { ApiCustomer } from '../types/api';

export const customersService = {
  async list(): Promise<CustomerSummary[]> {
    if (USE_MOCK_API) {
      return mockAdapter.listCustomers();
    }
    const { data } = await apiClient.get<ApiCustomer[]>(API_ENDPOINTS.customers);
    return data.map(mapCustomerFromApi);
  },
};
