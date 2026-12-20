import { apiClient } from './api';
import { API_ENDPOINTS, USE_MOCK_API } from './config';
import {
  mapServiceFromApi,
  mapServicePatchToApi,
  mapServiceToApiPayload,
  toNumericId,
} from './mappers';
import { mockAdapter } from './mockAdapter';
import type { ServiceItem, ServicePayload } from '../types';
import type { ApiService } from '../types/api';

export const servicesService = {
  async list(activeOnly = false): Promise<ServiceItem[]> {
    if (USE_MOCK_API) {
      return mockAdapter.listServices(activeOnly);
    }
    const { data } = await apiClient.get<ApiService[]>(API_ENDPOINTS.services, {
      params: activeOnly ? { is_active: true } : undefined,
    });
    return data.map(mapServiceFromApi);
  },

  async create(payload: ServicePayload): Promise<ServiceItem> {
    if (USE_MOCK_API) {
      return mockAdapter.createService(payload);
    }
    const body = mapServiceToApiPayload(payload);
    const { data } = await apiClient.post<ApiService>(API_ENDPOINTS.services, body);
    return mapServiceFromApi(data);
  },

  async update(id: string, patch: Partial<ServicePayload>): Promise<ServiceItem> {
    if (USE_MOCK_API) {
      return mockAdapter.updateService(id, patch);
    }
    const numericId = toNumericId(id);
    const body = mapServicePatchToApi(patch);
    const { data } = await apiClient.patch<ApiService>(
      API_ENDPOINTS.serviceDetail(String(numericId)),
      body
    );
    return mapServiceFromApi(data);
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCK_API) {
      return mockAdapter.deleteService(id);
    }
    const numericId = toNumericId(id);
    await apiClient.delete(API_ENDPOINTS.serviceDetail(String(numericId)));
  },
};
