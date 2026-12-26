import { apiClient } from './api';
import { API_ENDPOINTS, USE_MOCK_API } from './config';
import { mapRepairPhotoFromApi } from './mappers';
import type { CreateRepairPhotoPayload, RepairPhotoItem } from '../types';
import type { ApiRepairPhoto } from '../types/api';

export const galleryService = {
  async listPublic(): Promise<RepairPhotoItem[]> {
    if (USE_MOCK_API) {
      return [];
    }
    const { data } = await apiClient.get<ApiRepairPhoto[]>(API_ENDPOINTS.gallery);
    return data.map(mapRepairPhotoFromApi);
  },

  async listAll(): Promise<RepairPhotoItem[]> {
    if (USE_MOCK_API) {
      return [];
    }
    const { data } = await apiClient.get<ApiRepairPhoto[]>(API_ENDPOINTS.galleryManage);
    return data.map(mapRepairPhotoFromApi);
  },

  async create(payload: CreateRepairPhotoPayload): Promise<RepairPhotoItem> {
    if (USE_MOCK_API) {
      throw new Error('Uploading repair photos requires live Django API mode.');
    }

    if (payload.image) {
      const formData = new FormData();
      formData.append('image', payload.image);
      formData.append('title', payload.title.trim());
      if (payload.vehicleLabel?.trim()) formData.append('vehicle_label', payload.vehicleLabel.trim());
      if (payload.borough?.trim()) formData.append('borough', payload.borough.trim());
      if (payload.serviceName?.trim()) formData.append('service_name', payload.serviceName.trim());
      if (payload.caption?.trim()) formData.append('caption', payload.caption.trim());
      formData.append('is_published', String(payload.isPublished ?? true));

      const { data } = await apiClient.post<ApiRepairPhoto>(API_ENDPOINTS.gallery, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return mapRepairPhotoFromApi(data);
    }

    const { data } = await apiClient.post<ApiRepairPhoto>(API_ENDPOINTS.gallery, {
      title: payload.title.trim(),
      image_url: payload.imageUrl?.trim() || '',
      vehicle_label: payload.vehicleLabel?.trim() || '',
      borough: payload.borough?.trim() || '',
      service_name: payload.serviceName?.trim() || '',
      caption: payload.caption?.trim() || '',
      is_published: payload.isPublished ?? true,
    });
    return mapRepairPhotoFromApi(data);
  },

  async update(
    id: string,
    patch: Partial<Pick<RepairPhotoItem, 'title' | 'vehicleLabel' | 'borough' | 'serviceName' | 'caption' | 'isPublished'>>
  ): Promise<RepairPhotoItem> {
    if (USE_MOCK_API) {
      throw new Error('Managing repair photos requires live Django API mode.');
    }
    const body: Record<string, unknown> = {};
    if (patch.title !== undefined) body.title = patch.title.trim();
    if (patch.vehicleLabel !== undefined) body.vehicle_label = patch.vehicleLabel.trim();
    if (patch.borough !== undefined) body.borough = patch.borough.trim();
    if (patch.serviceName !== undefined) body.service_name = patch.serviceName.trim();
    if (patch.caption !== undefined) body.caption = patch.caption.trim();
    if (patch.isPublished !== undefined) body.is_published = patch.isPublished;

    const { data } = await apiClient.patch<ApiRepairPhoto>(
      API_ENDPOINTS.galleryDetail(id),
      body
    );
    return mapRepairPhotoFromApi(data);
  },

  async remove(id: string): Promise<void> {
    if (USE_MOCK_API) {
      throw new Error('Deleting repair photos requires live Django API mode.');
    }
    await apiClient.delete(API_ENDPOINTS.galleryDetail(id));
  },
};
