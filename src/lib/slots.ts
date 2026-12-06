import { and, eq, ne, or } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { appointments, doctorLeaves, doctorSchedules } from '../db/schema.ts';

export interface TimeSlotOption {
  time: string;
  label: string;
  available: boolean;
  reason?: string;
}

export interface SlotAvailabilityResult {
  date: string;
  doctorId: number;
  isAvailableDay: boolean;
  unavailableReason?: string;
  slotDurationMinutes: number;
  slots: TimeSlotOption[];
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function toHHMM(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${mStr} ${period}`;
}

export function getTodayIST(): { dateStr: string; minutesNow: number } {
  const now = new Date();
  const istOffsetMs = 330 * 60 * 1000;
  const ist = new Date(now.getTime() + istOffsetMs);
  const dateStr = ist.toISOString().slice(0, 10);
  const minutesNow = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  return { dateStr, minutesNow };
}

export function getDayOfWeekFromDateStr(dateStr: string): number {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return d.getUTCDay();
}

export async function getDoctorAvailableSlots(
  doctorId: number,
  dateStr: string
): Promise<SlotAvailabilityResult> {
  const { dateStr: todayIST, minutesNow } = getTodayIST();

  if (dateStr < todayIST) {
    return {
      date: dateStr,
      doctorId,
      isAvailableDay: false,
      unavailableReason: 'Past dates cannot be selected for appointments.',
      slotDurationMinutes: 15,
      slots: [],
    };
  }

  // Check doctor leaves and hospital-wide holidays
  const leaves = await db
    .select()
    .from(doctorLeaves)
    .where(
      or(
        eq(doctorLeaves.doctorId, doctorId),
        eq(doctorLeaves.isHospitalHoliday, true)
      )
    );

  const matchingLeave = leaves.find((leave) => {
    const start = leave.leaveDate;
    const end = leave.endDate || leave.leaveDate;
    return dateStr >= start && dateStr <= end;
  });

  if (matchingLeave) {
    return {
      date: dateStr,
      doctorId,
      isAvailableDay: false,
      unavailableReason: matchingLeave.isHospitalHoliday
        ? `Hospital OPD closed: ${matchingLeave.reason}`
        : `Doctor unavailable: ${matchingLeave.reason}`,
      slotDurationMinutes: 15,
      slots: [],
    };
  }

  const dayOfWeek = getDayOfWeekFromDateStr(dateStr);
  const schedules = await db
    .select()
    .from(doctorSchedules)
    .where(
      and(
        eq(doctorSchedules.doctorId, doctorId),
        eq(doctorSchedules.dayOfWeek, dayOfWeek),
        eq(doctorSchedules.isActive, true)
      )
    );

  if (schedules.length === 0) {
    return {
      date: dateStr,
      doctorId,
      isAvailableDay: false,
      unavailableReason: 'No consultation schedule configured for this day.',
      slotDurationMinutes: 15,
      slots: [],
    };
  }

  // Fetch active (non-cancelled) appointments on this date for this doctor
  const existingAppointments = await db
    .select({ slotTime: appointments.slotTime })
    .from(appointments)
    .where(
      and(
        eq(appointments.doctorId, doctorId),
        eq(appointments.appointmentDate, dateStr),
        ne(appointments.status, 'cancelled')
      )
    );

  const bookedTimes = new Set(existingAppointments.map((a) => a.slotTime));
  const generatedSlots: TimeSlotOption[] = [];
  const seenTimes = new Set<string>();
  let primaryDuration = 15;

  for (const sched of schedules) {
    primaryDuration = sched.slotDurationMinutes || 15;
    const startMin = toMinutes(sched.startTime);
    const endMin = toMinutes(sched.endTime);
    const breakStartMin = sched.breakStart ? toMinutes(sched.breakStart) : null;
    const breakEndMin = sched.breakEnd ? toMinutes(sched.breakEnd) : null;

    for (
      let t = startMin;
      t + primaryDuration <= endMin;
      t += primaryDuration
    ) {
      // Skip break window
      if (
        breakStartMin !== null &&
        breakEndMin !== null &&
        t >= breakStartMin &&
        t < breakEndMin
      ) {
        continue;
      }

      const timeStr = toHHMM(t);
      if (seenTimes.has(timeStr)) continue;
      seenTimes.add(timeStr);

      // Same-day cutoff (require at least 30 minutes notice)
      if (dateStr === todayIST && t <= minutesNow + 30) {
        continue;
      }

      const isBooked = bookedTimes.has(timeStr);
      generatedSlots.push({
        time: timeStr,
        label: formatTime12h(timeStr),
        available: !isBooked,
        reason: isBooked ? 'Reserved' : undefined,
      });
    }
  }

  generatedSlots.sort((a, b) => a.time.localeCompare(b.time));

  return {
    date: dateStr,
    doctorId,
    isAvailableDay: generatedSlots.some((s) => s.available),
    unavailableReason:
      generatedSlots.length === 0
        ? 'No remaining consultation slots for this date.'
        : undefined,
    slotDurationMinutes: primaryDuration,
    slots: generatedSlots,
  };
}
