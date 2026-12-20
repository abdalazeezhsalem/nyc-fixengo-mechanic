import { useCallback, useEffect, useState } from 'react';
import { servicesService } from '../services/servicesService';
import { settingsService } from '../services/settingsService';
import { normalizeApiError } from '../services/api';
import type { BusinessSettings, ServiceItem, TestimonialItem } from '../types';
import { DEFAULT_SETTINGS } from '../services/mockAdapter';

export function usePublicData() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_SETTINGS);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [srvList, bizSettings, reviewList] = await Promise.all([
        servicesService.list(true),
        settingsService.get(),
        settingsService.listTestimonials(),
      ]);
      setServices(srvList);
      setSettings(bizSettings);
      setTestimonials(reviewList);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { services, settings, testimonials, isLoading, error, reload: load };
}
