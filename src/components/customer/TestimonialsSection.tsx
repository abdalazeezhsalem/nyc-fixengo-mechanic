import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MessageSquareQuote,
  Star,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { settingsService } from '../../services/settingsService';
import { normalizeApiError } from '../../services/api';
import { formatShortDate } from '../../utils/dashboardStats';
import type { TestimonialItem } from '../../types';

interface TestimonialsSectionProps {
  testimonials: TestimonialItem[];
  onBookClick: () => void;
  onReviewCreated?: (item: TestimonialItem) => void;
}

const BOROUGH_OPTIONS = ['Manhattan', 'Brooklyn', 'Queens', 'Bronx', 'Staten Island'];

function StarRow({ rating }: { rating: number }) {
  const safe = Math.min(5, Math.max(1, Math.round(rating || 5)));
  return (
    <div className="flex items-center gap-0.5" aria-label={`${safe} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${
            i < safe ? 'fill-[#FACC15] text-[#FACC15]' : 'text-white/20'
          }`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export function TestimonialsSection({
  testimonials,
  onBookClick,
  onReviewCreated,
}: TestimonialsSectionProps) {
  const { isAuthenticated, user } = useAuth();
  const [borough, setBorough] = useState('Brooklyn');
  const [vehicleLabel, setVehicleLabel] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (comment.trim().length < 10) {
      setError('Please write at least 10 characters about your experience.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await settingsService.createTestimonial({
        borough,
        vehicleLabel: vehicleLabel.trim(),
        rating,
        comment: comment.trim(),
      });
      setComment('');
      setVehicleLabel('');
      setRating(5);
      setSuccess('Thank you! Your review is now live for other drivers to see.');
      onReviewCreated?.(created);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full bg-[#0A1628] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FACC15] transition-colors';

  return (
    <section id="testimonials" className="py-16 sm:py-20 bg-[#0A1628] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FACC15] mb-2">
              <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
              <span>Customer Reviews</span>
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white">
              What NYC Drivers Say About FixNGo
            </h2>
          </div>
          <p className="text-sm text-[#B8C7DC] max-w-sm leading-relaxed">
            Real feedback posted by signed-in customers across all five boroughs.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Published reviews */}
          <div className="lg:col-span-7 xl:col-span-8">
            {testimonials.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-5">
                {testimonials.map((item) => (
                  <figure
                    key={item.id}
                    className="bg-[#10223D] border border-white/10 p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <StarRow rating={item.rating} />
                      <blockquote className="text-sm text-[#DCE6F2] leading-relaxed">
                        “{item.comment}”
                      </blockquote>
                    </div>
                    <figcaption className="text-xs text-[#B8C7DC] border-t border-white/10 pt-4 flex items-end justify-between gap-3">
                      <div>
                        <span className="text-white font-semibold block">{item.authorName}</span>
                        <span>
                          {item.borough}
                          {item.vehicleLabel ? ` · ${item.vehicleLabel}` : ''}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] shrink-0">
                        {formatShortDate(item.createdAt.slice(0, 10))}
                      </span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <div className="bg-[#10223D] border border-white/10 p-8 sm:p-10 text-center space-y-3">
                <MessageSquareQuote
                  className="h-7 w-7 text-[#FACC15]/80 mx-auto"
                  aria-hidden="true"
                />
                <h3 className="text-base font-semibold text-white">No reviews yet</h3>
                <p className="text-sm text-[#B8C7DC] max-w-md mx-auto">
                  Had your vehicle serviced by FixNGo? Be the first to share your experience.
                </p>
              </div>
            )}
          </div>

          {/* Leave a review panel */}
          <div className="lg:col-span-5 xl:col-span-4 bg-[#10223D] border border-white/10 p-6">
            <h3 className="text-base font-semibold text-white mb-1">Share Your Experience</h3>
            <p className="text-xs text-[#B8C7DC] mb-5">
              {isAuthenticated
                ? `Posting as ${`${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim() || user?.username || 'Member'}.`
                : 'Sign in to leave a public review for FixNGo.'}
            </p>

            {isAuthenticated ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <span className="block text-xs font-medium text-white mb-2">Rating</span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setRating(value)}
                        aria-label={`Rate ${value} star${value === 1 ? '' : 's'}`}
                        className="p-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FACC15]"
                      >
                        <Star
                          className={`h-6 w-6 transition-colors ${
                            value <= rating
                              ? 'fill-[#FACC15] text-[#FACC15]'
                              : 'text-white/25 hover:text-[#FACC15]/70'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-4">
                  <div>
                    <label htmlFor="review-borough" className="block text-xs font-medium text-white mb-1.5">
                      Borough *
                    </label>
                    <select
                      id="review-borough"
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

                  <div>
                    <label htmlFor="review-vehicle" className="block text-xs font-medium text-white mb-1.5">
                      Vehicle (optional)
                    </label>
                    <input
                      id="review-vehicle"
                      type="text"
                      value={vehicleLabel}
                      onChange={(e) => setVehicleLabel(e.target.value)}
                      placeholder="e.g. 2020 Toyota Camry"
                      maxLength={120}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="review-comment" className="block text-xs font-medium text-white mb-1.5">
                    Your Review *
                  </label>
                  <textarea
                    id="review-comment"
                    rows={4}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="How was the service, timing, and pricing?"
                    maxLength={1000}
                    className={inputClass}
                  />
                </div>

                {error && (
                  <p role="alert" className="flex items-start gap-2 text-xs text-red-300">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{error}</span>
                  </p>
                )}

                {success && (
                  <p role="status" className="flex items-start gap-2 text-xs text-[#FACC15]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{success}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>{isSubmitting ? 'Publishing...' : 'Publish Review'}</span>
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                <Link
                  to="/login"
                  className="block w-full text-center py-3 text-sm font-semibold bg-[#FACC15] text-[#0A1628] hover:bg-[#EAB308] transition-colors"
                >
                  Sign In to Leave a Review
                </Link>
                <p className="text-xs text-[#B8C7DC] text-center">
                  New here?{' '}
                  <Link to="/register" className="text-white hover:text-[#FACC15] underline">
                    Create an account
                  </Link>
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 flex justify-start">
          <button
            type="button"
            onClick={onBookClick}
            className="text-sm font-semibold text-[#FACC15] hover:text-white transition-colors cursor-pointer"
          >
            Book a service with FixNGo →
          </button>
        </div>
      </div>
    </section>
  );
}
