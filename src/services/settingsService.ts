import { apiClient } from './api';
import { API_ENDPOINTS, USE_MOCK_API } from './config';
import {
  mapSettingsFromApi,
  mapSettingsPatchToApi,
  mapTestimonialFromApi,
} from './mappers';
import { mockAdapter } from './mockAdapter';
import type { BusinessSettings, TestimonialItem } from '../types';
import type { ApiSettings, ApiTestimonial } from '../types/api';

export const settingsService = {
  async get(): Promise<BusinessSettings> {
    if (USE_MOCK_API) {
      return mockAdapter.getSettings();
    }
    const { data } = await apiClient.get<ApiSettings>(API_ENDPOINTS.settings);
    return mapSettingsFromApi(data);
  },

  async update(patch: Partial<BusinessSettings>): Promise<BusinessSettings> {
    if (USE_MOCK_API) {
      return mockAdapter.updateSettings(patch);
    }
    const body = mapSettingsPatchToApi(patch);
    const { data } = await apiClient.patch<ApiSettings>(API_ENDPOINTS.settings, body);
    return mapSettingsFromApi(data);
  },

  async listTestimonials(): Promise<TestimonialItem[]> {
    if (USE_MOCK_API) {
      return mockAdapter.listTestimonials();
    }
    const { data } = await apiClient.get<ApiTestimonial[]>(API_ENDPOINTS.testimonials);
    return data.map(mapTestimonialFromApi);
  },
};
