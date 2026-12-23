import {
  CheckCircle2,
  Clock,
  Navigation,
  Wrench,
  XCircle,
  CalendarCheck,
} from 'lucide-react';
import { BOOKING_STATUS_LABELS, BookingStatus } from '../../types';

interface StatusLabelProps {
  status: BookingStatus;
}

const STATUS_STYLE_MAP: Record<
  BookingStatus,
  { colorClass: string; icon: typeof Clock; barClass: string }
> = {
  [BookingStatus.PENDING]: {
    colorClass: 'text-[#FACC15]',
    icon: Clock,
    barClass: 'bg-[#FACC15]',
  },
  [BookingStatus.CONFIRMED]: {
    colorClass: 'text-sky-400',
    icon: CalendarCheck,
    barClass: 'bg-sky-400',
  },
  [BookingStatus.ON_THE_WAY]: {
    colorClass: 'text-amber-400',
    icon: Navigation,
    barClass: 'bg-amber-400',
  },
  [BookingStatus.IN_PROGRESS]: {
    colorClass: 'text-indigo-400',
    icon: Wrench,
    barClass: 'bg-indigo-400',
  },
  [BookingStatus.COMPLETED]: {
    colorClass: 'text-emerald-400',
    icon: CheckCircle2,
    barClass: 'bg-emerald-400',
  },
  [BookingStatus.CANCELLED]: {
    colorClass: 'text-[#B8C7DC]',
    icon: XCircle,
    barClass: 'bg-neutral-500',
  },
};

export function getStatusBarClass(status: BookingStatus): string {
  return STATUS_STYLE_MAP[status].barClass;
}

export function StatusLabel({ status }: StatusLabelProps) {
  const { colorClass, icon: Icon } = STATUS_STYLE_MAP[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{BOOKING_STATUS_LABELS[status]}</span>
    </span>
  );
}
