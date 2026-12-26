import { apiClient } from './api';
import { API_ENDPOINTS, USE_MOCK_API } from './config';
import {
  mapSettingsFromApi,
  mapSettingsPatchToApi,
  mapTestimonialFromApi,
} from './mappers';
import { mockAdapter } from './mockAdapter';
import type {
  BusinessSettings,
  CreateTestimonialPayload,
  TestimonialItem,
} from '../types';
import type {
  ApiCreateTestimonialPayload,
  ApiSettings,
  ApiTestimonial,
} from '../types/api';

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

  async listAllTestimonials(): Promise<TestimonialItem[]> {
    if (USE_MOCK_API) {
      return mockAdapter.listTestimonials();
    }
    const { data } = await apiClient.get<ApiTestimonial[]>(API_ENDPOINTS.testimonialsManage);
    return data.map(mapTestimonialFromApi);
  },

  async createTestimonial(payload: CreateTestimonialPayload): Promise<TestimonialItem> {
    if (USE_MOCK_API) {
      return {
        id: `rev-${Date.now()}`,
        authorName: payload.authorName?.trim() || 'Customer',
        borough: payload.borough.trim(),
        vehicleLabel: payload.vehicleLabel?.trim() || '',
        rating: payload.rating,
        comment: payload.comment.trim(),
        isPublished: true,
        createdAt: new Date().toISOString(),
      };
    }
    const body: ApiCreateTestimonialPayload = {
      ...(payload.authorName?.trim() ? { author_name: payload.authorName.trim() } : {}),
      borough: payload.borough.trim(),
      vehicle_label: payload.vehicleLabel?.trim() || '',
      rating: payload.rating,
      comment: payload.comment.trim(),
    };
    const { data } = await apiClient.post<ApiTestimonial>(API_ENDPOINTS.testimonials, body);
    return mapTestimonialFromApi(data);
  },

  async updateTestimonial(
    id: string,
    patch: { isPublished: boolean }
  ): Promise<TestimonialItem> {
    if (USE_MOCK_API) {
      throw new Error('Review moderation requires live Django API mode.');
    }
    const { data } = await apiClient.patch<ApiTestimonial>(
      API_ENDPOINTS.testimonialDetail(id),
      { is_published: patch.isPublished }
    );
    return mapTestimonialFromApi(data);
  },

  async deleteTestimonial(id: string): Promise<void> {
    if (USE_MOCK_API) {
      throw new Error('Review moderation requires live Django API mode.');
    }
    await apiClient.delete(API_ENDPOINTS.testimonialDetail(id));
  },
};
