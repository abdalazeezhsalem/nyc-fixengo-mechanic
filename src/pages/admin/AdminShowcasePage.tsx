import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  MessageSquareQuote,
  Star,
  Trash2,
} from 'lucide-react';
import { galleryService } from '../../services/galleryService';
import { settingsService } from '../../services/settingsService';
import { normalizeApiError } from '../../services/api';
import { formatShortDate } from '../../utils/dashboardStats';
import type { RepairPhotoItem, TestimonialItem } from '../../types';

const BOROUGH_OPTIONS = ['Manhattan', 'Brooklyn', 'Queens', 'Bronx', 'Staten Island'];
const MAX_PREVIEW_BYTES = 5 * 1024 * 1024;

export function AdminShowcasePage() {
  const [tab, setTab] = useState<'photos' | 'reviews'>('photos');
  const [photos, setPhotos] = useState<RepairPhotoItem[]>([]);
  const [reviews, setReviews] = useState<TestimonialItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  // Photo upload form
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [vehicleLabel, setVehicleLabel] = useState('');
  const [borough, setBorough] = useState('Brooklyn');
  const [serviceName, setServiceName] = useState('');
  const [caption, setCaption] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setNotice(null);
    const [photosRes, reviewsRes] = await Promise.allSettled([
      galleryService.listAll(),
      settingsService.listAllTestimonials(),
    ]);

    if (photosRes.status === 'fulfilled') {
      setPhotos(photosRes.value);
    } else {
      setPhotos([]);
      setNotice({ kind: 'error', text: normalizeApiError(photosRes.reason).message });
    }

    if (reviewsRes.status === 'fulfilled') {
      setReviews(reviewsRes.value);
    } else {
      setReviews([]);
      if (photosRes.status === 'fulfilled') {
        setNotice({ kind: 'error', text: normalizeApiError(reviewsRes.reason).message });
      }
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNotice(null);
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setNotice({ kind: 'error', text: 'Only JPEG, PNG, and WebP images are allowed.' });
      e.target.value = '';
      return;
    }
    if (file.size > MAX_PREVIEW_BYTES) {
      setNotice({ kind: 'error', text: 'Image must be 5 MB or smaller.' });
      e.target.value = '';
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    if (!selectedFile) {
      setNotice({ kind: 'error', text: 'Please select a photo to upload.' });
      return;
    }
    if (!title.trim()) {
      setNotice({ kind: 'error', text: 'Please enter a short title for this repair job.' });
      return;
    }

    setIsUploading(true);
    try {
      const created = await galleryService.create({
        image: selectedFile,
        title: title.trim(),
        vehicleLabel: vehicleLabel.trim(),
        borough,
        serviceName: serviceName.trim(),
        caption: caption.trim(),
        isPublished: true,
      });
      setPhotos((prev) => [created, ...prev]);
      setTitle('');
      setVehicleLabel('');
      setServiceName('');
      setCaption('');
      setSelectedFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setNotice({ kind: 'success', text: 'Photo uploaded and published to the website gallery.' });
    } catch (err) {
      setNotice({ kind: 'error', text: normalizeApiError(err).message });
    } finally {
      setIsUploading(false);
    }
  };

  const togglePhotoVisibility = async (photo: RepairPhotoItem) => {
    setNotice(null);
    try {
      const updated = await galleryService.update(photo.id, { isPublished: !photo.isPublished });
      setPhotos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err) {
      setNotice({ kind: 'error', text: normalizeApiError(err).message });
    }
  };

  const removePhoto = async (photo: RepairPhotoItem) => {
    if (!window.confirm(`Delete photo "${photo.title}"?`)) return;
    setNotice(null);
    try {
      await galleryService.remove(photo.id);
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      setNotice({ kind: 'success', text: 'Photo deleted.' });
    } catch (err) {
      setNotice({ kind: 'error', text: normalizeApiError(err).message });
    }
  };

  const toggleReviewVisibility = async (review: TestimonialItem) => {
    setNotice(null);
    try {
      const updated = await settingsService.updateTestimonial(review.id, {
        isPublished: !(review.isPublished ?? true),
      });
      setReviews((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } catch (err) {
      setNotice({ kind: 'error', text: normalizeApiError(err).message });
    }
  };

  const removeReview = async (review: TestimonialItem) => {
    if (!window.confirm(`Delete review by "${review.authorName}"?`)) return;
    setNotice(null);
    try {
      await settingsService.deleteTestimonial(review.id);
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
      setNotice({ kind: 'success', text: 'Review deleted.' });
    } catch (err) {
      setNotice({ kind: 'error', text: normalizeApiError(err).message });
    }
  };

  const inputClass =
    'w-full bg-[#0A1628] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FACC15]';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Reviews &amp; Gallery
          </h2>
          <p className="text-sm text-[#B8C7DC] mt-1">
            Upload completed repair photos and manage customer reviews displayed on the home page.
          </p>
        </div>

        <div className="flex border border-white/15 bg-[#10223D] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTab('photos')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'photos'
                ? 'bg-[#FACC15] text-[#0A1628]'
                : 'text-[#B8C7DC] hover:text-white'
            }`}
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Repair Photos ({photos.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('reviews')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'reviews'
                ? 'bg-[#FACC15] text-[#0A1628]'
                : 'text-[#B8C7DC] hover:text-white'
            }`}
          >
            <MessageSquareQuote className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reviews ({reviews.length})</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          role={notice.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2.5 p-4 border text-xs ${
            notice.kind === 'error'
              ? 'border-red-500/40 bg-red-950/40 text-red-200'
              : 'border-[#FACC15]/40 bg-[#FACC15]/10 text-[#FACC15]'
          }`}
        >
          {notice.kind === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {tab === 'photos' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Upload form */}
          <form
            onSubmit={handleUpload}
            className="lg:col-span-5 bg-[#10223D] border border-white/10 p-6 space-y-4"
          >
            <h3 className="text-sm font-semibold text-white border-b border-white/10 pb-3">
              Upload Repair Photo
            </h3>

            <div>
              <label htmlFor="gallery-file" className="block text-xs font-medium text-white mb-1.5">
                Photo (JPEG, PNG, WebP · max 5 MB) *
              </label>
              <input
                ref={fileInputRef}
                id="gallery-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="block w-full text-xs text-[#B8C7DC] file:mr-3 file:py-2 file:px-3 file:border-0 file:text-xs file:font-semibold file:bg-[#FACC15] file:text-[#0A1628] hover:file:bg-[#EAB308] file:cursor-pointer"
              />
              {previewUrl && (
                <div className="mt-3 aspect-[4/3] w-full overflow-hidden border border-white/15 bg-black">
                  <img src={previewUrl} alt="Upload preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="gallery-title" className="block text-xs font-medium text-white mb-1.5">
                Job Title *
              </label>
              <input
                id="gallery-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Front Brakes & Rotors Replacement"
                maxLength={120}
                className={inputClass}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="gallery-vehicle" className="block text-xs font-medium text-white mb-1.5">
                  Vehicle
                </label>
                <input
                  id="gallery-vehicle"
                  type="text"
                  value={vehicleLabel}
                  onChange={(e) => setVehicleLabel(e.target.value)}
                  placeholder="e.g. 2020 BMW X5"
                  maxLength={120}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="gallery-borough" className="block text-xs font-medium text-white mb-1.5">
                  Borough
                </label>
                <select
                  id="gallery-borough"
                  value={borough}
                  onChange={(e) => setBorough(e.target.value)}
                  className={inputClass}
                >
                  {BOROUGH_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="gallery-service" className="block text-xs font-medium text-white mb-1.5">
                Service Performed
              </label>
              <input
                id="gallery-service"
                type="text"
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                placeholder="e.g. Brakes & Rotors"
                maxLength={100}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="gallery-caption" className="block text-xs font-medium text-white mb-1.5">
                Short Note (optional)
              </label>
              <textarea
                id="gallery-caption"
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Briefly describe the repair completed on site."
                maxLength={500}
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={isUploading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isUploading ? 'Uploading...' : 'Publish Repair Photo'}</span>
            </button>
          </form>

          {/* Existing photos */}
          <div className="lg:col-span-7">
            {isLoading ? (
              <div className="grid sm:grid-cols-2 gap-4">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="h-60 bg-[#10223D] border border-white/10 animate-pulse" />
                ))}
              </div>
            ) : photos.length === 0 ? (
              <div className="bg-[#10223D] border border-white/10 p-10 text-center text-sm text-[#B8C7DC]">
                No repair photos uploaded yet. Add your first completed job to build trust with new customers.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {photos.map((photo) => (
                  <article
                    key={photo.id}
                    className={`bg-[#10223D] border overflow-hidden flex flex-col ${
                      photo.isPublished ? 'border-white/10' : 'border-amber-500/40 opacity-75'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-black">
                      <img
                        src={photo.imageUrl}
                        alt={photo.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold text-white">{photo.title}</h4>
                          <span
                            className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 shrink-0 ${
                              photo.isPublished
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {photo.isPublished ? 'Live' : 'Hidden'}
                          </span>
                        </div>
                        <p className="text-xs text-[#B8C7DC] mt-1">
                          {[photo.vehicleLabel, photo.borough].filter(Boolean).join(' · ') || 'NYC'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => void togglePhotoVisibility(photo)}
                          className="inline-flex items-center gap-1.5 text-xs text-[#DCE6F2] hover:text-[#FACC15] cursor-pointer"
                        >
                          {photo.isPublished ? (
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{photo.isPublished ? 'Hide' : 'Publish'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void removePhoto(photo)}
                          className="inline-flex items-center gap-1.5 text-xs text-red-300 hover:text-red-200 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="space-y-3">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 bg-[#10223D] border border-white/10 animate-pulse" />
            ))
          ) : reviews.length === 0 ? (
            <div className="bg-[#10223D] border border-white/10 p-10 text-center text-sm text-[#B8C7DC]">
              No customer reviews submitted yet.
            </div>
          ) : (
            reviews.map((review) => {
              const isLive = review.isPublished ?? true;
              return (
                <article
                  key={review.id}
                  className={`bg-[#10223D] border p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                    isLive ? 'border-white/10' : 'border-amber-500/40 opacity-75'
                  }`}
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-sm font-semibold text-white">{review.authorName}</span>
                      <span className="text-xs text-[#B8C7DC]">
                        {review.borough}
                        {review.vehicleLabel ? ` · ${review.vehicleLabel}` : ''}
                      </span>
                      <span
                        className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 ${
                          isLive
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {isLive ? 'Live' : 'Hidden'}
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < review.rating ? 'fill-[#FACC15] text-[#FACC15]' : 'text-white/20'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                      <span className="text-[11px] font-mono text-[#B8C7DC] ml-2">
                        {formatShortDate(review.createdAt.slice(0, 10))}
                      </span>
                    </div>

                    <p className="text-sm text-[#DCE6F2] leading-relaxed">“{review.comment}”</p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => void toggleReviewVisibility(review)}
                      className="inline-flex items-center gap-1.5 text-xs text-[#DCE6F2] hover:text-[#FACC15] cursor-pointer"
                    >
                      {isLive ? (
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{isLive ? 'Hide' : 'Publish'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeReview(review)}
                      className="inline-flex items-center gap-1.5 text-xs text-red-300 hover:text-red-200 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
