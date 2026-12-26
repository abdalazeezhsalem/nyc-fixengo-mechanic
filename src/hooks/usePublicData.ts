import { useCallback, useEffect, useState } from 'react';
import { servicesService } from '../services/servicesService';
import { settingsService } from '../services/settingsService';
import { galleryService } from '../services/galleryService';
import { normalizeApiError } from '../services/api';
import type {
  BusinessSettings,
  RepairPhotoItem,
  ServiceItem,
  TestimonialItem,
} from '../types';
import { DEFAULT_SETTINGS } from '../services/mockAdapter';

export function usePublicData() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_SETTINGS);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [gallery, setGallery] = useState<RepairPhotoItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const [servicesResult, settingsResult, testimonialsResult, galleryResult] =
      await Promise.allSettled([
        servicesService.list(true),
        settingsService.get(),
        settingsService.listTestimonials(),
        galleryService.listPublic(),
      ]);

    if (servicesResult.status === 'fulfilled') {
      setServices(servicesResult.value);
    } else {
      setServices([]);
      setError(normalizeApiError(servicesResult.reason).message);
    }

    if (settingsResult.status === 'fulfilled') {
      setSettings(settingsResult.value);
    } else {
      setSettings(DEFAULT_SETTINGS);
    }

    if (testimonialsResult.status === 'fulfilled') {
      setTestimonials(testimonialsResult.value);
    } else {
      setTestimonials([]);
    }

    if (galleryResult.status === 'fulfilled') {
      setGallery(galleryResult.value);
    } else {
      setGallery([]);
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    services,
    settings,
    testimonials,
    gallery,
    isLoading,
    error,
    reload: load,
  };
}
