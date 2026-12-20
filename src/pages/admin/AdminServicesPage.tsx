import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Wrench } from 'lucide-react';
import { servicesService } from '../../services/servicesService';
import { normalizeApiError } from '../../services/api';
import type { ServiceItem, ServicePayload } from '../../types';
import { EmptyState } from '../../components/common/EmptyState';

const EMPTY_PAYLOAD: ServicePayload = {
  name: '',
  category: 'Diagnostics',
  shortDescription: '',
  estimatedDuration: '60 min',
  priceNote: 'Quote after inspection',
  isActive: true,
};

export function AdminServicesPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [conflictService, setConflictService] = useState<{ item: ServiceItem; message: string } | null>(
    null
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [form, setForm] = useState<ServicePayload>(EMPTY_PAYLOAD);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setConflictService(null);
    try {
      const list = await servicesService.list(false);
      setServices(list);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_PAYLOAD);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: ServiceItem) => {
    setEditing(item);
    setForm({
      name: item.name,
      category: item.category,
      shortDescription: item.shortDescription,
      estimatedDuration: item.estimatedDuration,
      priceNote: item.priceNote,
      isActive: item.isActive,
      displayOrder: item.displayOrder,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 3 || form.shortDescription.trim().length < 10) {
      setFormError('Enter a service name and a brief description (at least 10 characters).');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        const updated = await servicesService.update(editing.id, form);
        setServices((prev) => prev.map((s) => (s.id === editing.id ? updated : s)));
      } else {
        const created = await servicesService.create(form);
        setServices((prev) => [...prev, created]);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(normalizeApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: ServiceItem) => {
    setError(null);
    setConflictService(null);
    try {
      const updated = await servicesService.update(item.id, { isActive: !item.isActive });
      setServices((prev) => prev.map((s) => (s.id === item.id ? updated : s)));
    } catch (err) {
      setError(normalizeApiError(err).message);
    }
  };

  const handleDeactivateConflict = async (item: ServiceItem) => {
    setError(null);
    try {
      const updated = await servicesService.update(item.id, { isActive: false });
      setServices((prev) => prev.map((s) => (s.id === item.id ? updated : s)));
      setConflictService(null);
    } catch (err) {
      setError(normalizeApiError(err).message);
    }
  };

  const handleDelete = async (item: ServiceItem) => {
    setError(null);
    setConflictService(null);
    try {
      await servicesService.remove(item.id);
      setServices((prev) => prev.filter((s) => s.id !== item.id));
    } catch (err) {
      const normalized = normalizeApiError(err);
      const isReferenced =
        normalized.status === 409 ||
        normalized.message.toLowerCase().includes('deactivate it instead');
      if (isReferenced) {
        setConflictService({
          item,
          message:
            normalized.message ||
            'This service is referenced by existing bookings and cannot be deleted.',
        });
      } else {
        setError(normalized.message);
      }
    }
  };

  const inputClass =
    'w-full bg-[#111111] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FACC15]';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Services Catalog
          </h2>
          <p className="text-sm text-[#A3A3A3] mt-1">
            Manage services displayed on the booking form (
            <span className="font-mono">/api/services/</span>).
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#FACC15] text-[#111111] hover:bg-[#EAB308] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Service</span>
        </button>
      </div>

      {conflictService && (
        <div
          role="alert"
          className="p-4 border border-amber-500/40 bg-amber-950/30 text-sm text-amber-200 flex flex-wrap items-center justify-between gap-4"
        >
          <span>{conflictService.message}</span>
          <div className="flex items-center gap-2">
            {conflictService.item.isActive && (
              <button
                type="button"
                onClick={() => void handleDeactivateConflict(conflictService.item)}
                className="px-3 py-1.5 text-xs font-semibold bg-[#FACC15] text-[#111111] hover:bg-[#EAB308] cursor-pointer whitespace-nowrap"
              >
                Deactivate instead
              </button>
            )}
            <button
              type="button"
              onClick={() => setConflictService(null)}
              className="px-3 py-1.5 text-xs text-amber-200 border border-amber-400/30 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-4 border border-red-500/40 bg-red-950/40 text-sm text-red-200 flex items-center justify-between gap-4"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void load()}
            className="px-3 py-1.5 text-xs font-semibold bg-[#FACC15] text-[#111111] cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {!error && (isLoading || services.length > 0) ? (
        <div className="bg-[#1C1C1C] border border-white/10 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#A3A3A3]">
                <th className="py-3.5 px-5 font-medium">Service</th>
                <th className="py-3.5 px-5 font-medium">Category</th>
                <th className="py-3.5 px-5 font-medium">Duration</th>
                <th className="py-3.5 px-5 font-medium">Pricing Note</th>
                <th className="py-3.5 px-5 font-medium">Visibility</th>
                <th className="py-3.5 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={6} className="py-3.5 px-5">
                        <div className="h-5 bg-white/5 animate-pulse" />
                      </td>
                    </tr>
                  ))
                : services.map((service) => (
                    <tr key={service.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="text-white font-medium">{service.name}</p>
                        <p className="text-xs text-[#A3A3A3] max-w-md truncate mt-0.5">
                          {service.shortDescription}
                        </p>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-[#A3A3A3] whitespace-nowrap">
                        {service.category}
                      </td>
                      <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-[#D4D4D4] whitespace-nowrap">
                        {service.estimatedDuration || '—'}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-[#A3A3A3] whitespace-nowrap">
                        {service.priceNote || '—'}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(service)}
                          className={`text-xs font-medium cursor-pointer ${
                            service.isActive ? 'text-emerald-400' : 'text-[#A3A3A3]'
                          }`}
                        >
                          {service.isActive ? 'Active' : 'Hidden'}
                        </button>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEdit(service)}
                            aria-label={`Edit ${service.name}`}
                            className="text-[#A3A3A3] hover:text-[#FACC15] cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(service)}
                            aria-label={`Delete ${service.name}`}
                            className="text-[#A3A3A3] hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      ) : (
        !error && (
          <EmptyState
            icon={Wrench}
            title="No services configured"
            description="Add your first automotive service so customers can request it on the booking form."
            actionLabel="Add First Service"
            onAction={openCreate}
          />
        )
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-modal-title"
        >
          <div className="w-full max-w-lg bg-[#1C1C1C] border border-white/15 p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 id="service-modal-title" className="text-lg font-semibold text-white">
                {editing ? 'Edit Service' : 'Add Service'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close service form"
                className="text-[#A3A3A3] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <p role="alert" className="text-xs text-red-400">
                  {formError}
                </p>
              )}

              <div>
                <label htmlFor="srv-name" className="block text-xs font-medium text-white mb-1.5">
                  Service Name *
                </label>
                <input
                  id="srv-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Alternator Replacement"
                  className={inputClass}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="srv-cat" className="block text-xs font-medium text-white mb-1.5">
                    Category
                  </label>
                  <input
                    id="srv-cat"
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="srv-dur" className="block text-xs font-medium text-white mb-1.5">
                    Estimated Duration
                  </label>
                  <input
                    id="srv-dur"
                    type="text"
                    value={form.estimatedDuration}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, estimatedDuration: e.target.value }))
                    }
                    placeholder="60 min"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="srv-price" className="block text-xs font-medium text-white mb-1.5">
                  Pricing Note
                </label>
                <input
                  id="srv-price"
                  type="text"
                  value={form.priceNote}
                  onChange={(e) => setForm((prev) => ({ ...prev, priceNote: e.target.value }))}
                  placeholder="Quote by vehicle"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="srv-desc" className="block text-xs font-medium text-white mb-1.5">
                  Short Description *
                </label>
                <textarea
                  id="srv-desc"
                  rows={3}
                  value={form.shortDescription}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, shortDescription: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                  className="accent-[#FACC15]"
                />
                <span>Show service on the customer booking website</span>
              </label>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs text-[#A3A3A3] border border-white/15 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold bg-[#FACC15] text-[#111111] hover:bg-[#EAB308] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
