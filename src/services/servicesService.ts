import { apiClient } from './api';
import { API_ENDPOINTS, USE_MOCK_API } from './config';
import { mockAdapter } from './mockAdapter';
import type { ServiceItem, ServicePayload } from '../types';

export const servicesService = {
  async list(activeOnly = false): Promise<ServiceItem[]> {
    if (USE_MOCK_API) {
      return mockAdapter.listServices(activeOnly);
    }
    const { data } = await apiClient.get<ServiceItem[]>(API_ENDPOINTS.services, {
      params: activeOnly ? { is_active: true } : undefined,
    });
    return data;
  },

  async create(payload: ServicePayload): Promise<ServiceItem> {
    if (USE_MOCK_API) {
      return mockAdapter.createService(payload);
    }
    const { data } = await apiClient.post<ServiceItem>(API_ENDPOINTS.services, payload);
    return data;
  },

  async update(id: string, patch: Partial<ServicePayload>): Promise<ServiceItem> {
    if (USE_MOCK_API) {
      return mockAdapter.updateService(id, patch);
    }
    const { data } = await apiClient.patch<ServiceItem>(
      API_ENDPOINTS.serviceDetail(id),
      patch
    );
    return data;
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCK_API) {
      return mockAdapter.deleteService(id);
    }
    await apiClient.delete(API_ENDPOINTS.serviceDetail(id));
  },
};
