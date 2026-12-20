import { apiClient } from './api';
import { API_ENDPOINTS, USE_MOCK_API } from './config';
import { mockAdapter } from './mockAdapter';
import type { BusinessSettings, TestimonialItem } from '../types';

export const settingsService = {
  async get(): Promise<BusinessSettings> {
    if (USE_MOCK_API) {
      return mockAdapter.getSettings();
    }
    const { data } = await apiClient.get<BusinessSettings>(API_ENDPOINTS.settings);
    return data;
  },

  async update(patch: Partial<BusinessSettings>): Promise<BusinessSettings> {
    if (USE_MOCK_API) {
      return mockAdapter.updateSettings(patch);
    }
    const { data } = await apiClient.patch<BusinessSettings>(API_ENDPOINTS.settings, patch);
    return data;
  },

  async listTestimonials(): Promise<TestimonialItem[]> {
    if (USE_MOCK_API) {
      return mockAdapter.listTestimonials();
    }
    const { data } = await apiClient.get<TestimonialItem[]>(API_ENDPOINTS.testimonials);
    return data;
  },
};
