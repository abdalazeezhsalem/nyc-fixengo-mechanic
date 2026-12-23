import { useCallback, useEffect, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { customersService } from '../../services/customersService';
import { normalizeApiError } from '../../services/api';
import type { CustomerSummary } from '../../types';
import { EmptyState } from '../../components/common/EmptyState';
import { formatShortDate } from '../../utils/dashboardStats';

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await customersService.list();
      setCustomers(list);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const query = search.trim().toLowerCase();
  const filtered = query
    ? customers.filter((c) =>
        `${c.fullName} ${c.phoneNumber} ${c.latestZipCode} ${c.vehicles.join(' ')}`
          .toLowerCase()
          .includes(query)
      )
    : customers;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Customers
        </h2>
        <p className="text-sm text-[#B8C7DC] mt-1">
          Customer directory grouped by phone number from <span className="font-mono">GET /api/customers/</span>.
        </p>
      </div>

      <div className="bg-[#10223D] border border-white/10 p-4">
        <div className="relative max-w-md">
          <Search
            className="h-4 w-4 text-[#B8C7DC] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, phone, vehicle, or ZIP..."
            aria-label="Search customers"
            className="w-full bg-[#0A1628] border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#FACC15]"
          />
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 border border-red-500/40 bg-red-950/40 text-sm text-red-200 flex items-center justify-between gap-4">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void load()}
            className="px-3 py-1.5 text-xs font-semibold bg-[#FACC15] text-[#0A1628] cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {!error && (isLoading || filtered.length > 0) ? (
        <div className="bg-[#10223D] border border-white/10 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#B8C7DC]">
                <th className="py-3.5 px-5 font-medium">Customer</th>
                <th className="py-3.5 px-5 font-medium">Phone</th>
                <th className="py-3.5 px-5 font-medium">Vehicles</th>
                <th className="py-3.5 px-5 font-medium">Latest Location</th>
                <th className="py-3.5 px-5 font-medium text-right">Bookings</th>
                <th className="py-3.5 px-5 font-medium">Last Date</th>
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
                : filtered.map((customer) => (
                    <tr key={customer.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-5 text-white font-medium whitespace-nowrap">
                        {customer.fullName}
                      </td>
                      <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-[#DCE6F2] whitespace-nowrap">
                        {customer.phoneNumber}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-[#B8C7DC]">
                        {customer.vehicles.join(', ')}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-[#B8C7DC] whitespace-nowrap">
                        {customer.latestServiceAddress} ·{' '}
                        <span className="font-mono tabular-nums">{customer.latestZipCode}</span>
                      </td>
                      <td className="py-3.5 px-5 font-mono tabular-nums text-right text-white">
                        {customer.totalBookings}
                      </td>
                      <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-[#B8C7DC] whitespace-nowrap">
                        {formatShortDate(customer.lastBookingDate)}
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      ) : (
        !error && (
          <EmptyState
            icon={Users}
            title="No customers found"
            description="Try clearing your search or submit a booking from the customer website."
            actionLabel={search ? 'Clear Search' : undefined}
            onAction={search ? () => setSearch('') : undefined}
          />
        )
      )}
    </div>
  );
}
