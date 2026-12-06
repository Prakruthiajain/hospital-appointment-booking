export const GOOGLE_MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=Sahyaadri+Multispeciality+Hospital+Race+Course+Road+Hassan+Karnataka+573201';

export const DAY_NAMES_SHORT = [
  'Sun',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
];

export const DAY_NAMES_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function formatTime12h(hhmm: string): string {
  if (!hhmm || !hhmm.includes(':')) return hhmm;
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${mStr} ${period}`;
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const clean = phoneDigits.replace(/\D/g, '') || '918172265033';
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function getStatusLabel(status: string): string {
  switch (status) {
    case 'pending':
      return 'Pending Confirmation';
    case 'confirmed':
      return 'Confirmed';
    case 'rescheduled':
      return 'Rescheduled';
    case 'cancelled':
      return 'Cancelled';
    case 'completed':
      return 'Completed';
    case 'no_show':
      return 'No-Show';
    default:
      return status;
  }
}

export function getStatusStyle(status: string): string {
  switch (status) {
    case 'confirmed':
      return 'text-[#13A89E] bg-[#13A89E]/10 border-[#13A89E]/30';
    case 'pending':
      return 'text-amber-800 bg-amber-50 border-amber-200';
    case 'rescheduled':
      return 'text-[#123B63] bg-[#123B63]/10 border-[#123B63]/20';
    case 'cancelled':
    case 'no_show':
      return 'text-[#D93030] bg-red-50 border-red-200';
    case 'completed':
      return 'text-emerald-800 bg-emerald-50 border-emerald-200';
    default:
      return 'text-slate-700 bg-slate-100 border-slate-200';
  }
}

export function summarizeDoctorDays(
  schedules: Array<{ dayOfWeek: number; isActive: boolean }> = []
): string {
  const activeDays = Array.from(
    new Set(schedules.filter((s) => s.isActive).map((s) => s.dayOfWeek))
  ).sort((a, b) => a - b);
  if (activeDays.length === 0) return 'Schedule by prior request';
  if (
    activeDays.length === 6 &&
    activeDays[0] === 1 &&
    activeDays[5] === 6
  ) {
    return 'Mon – Sat';
  }
  if (activeDays.length === 7) return 'Daily (Mon – Sun)';
  return activeDays.map((d) => DAY_NAMES_SHORT[d]).join(', ');
}
