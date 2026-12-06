import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Phone,
  RefreshCw,
  Stethoscope,
} from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import {
  DAY_NAMES_SHORT,
  formatTime12h,
  summarizeDoctorDays,
} from '../lib/formatters';
import type {
  AppointmentBookingResponse,
  SlotAvailabilityResponse,
  SlotSummaryDay,
  SlotSummaryResponse,
} from '../types/hospital';

interface BookingPageProps {
  preset?: {
    departmentId?: number;
    doctorId?: number;
    serviceId?: number;
  };
  resetKey?: number;
  navigate: (path: string) => void;
}

const STEPS = [
  'Department',
  'Doctor',
  'Visit Type',
  'Date',
  'Time Slot',
  'Patient Details',
  'Review',
  'Submitted',
];

function getISTDateList(days = 14): Array<{
  dateStr: string;
  dayShort: string;
  dateNum: string;
  monthShort: string;
}> {
  const now = new Date();
  const istMs = now.getTime() + 330 * 60 * 1000;
  const list = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(istMs + i * 86400_000);
    const dateStr = d.toISOString().slice(0, 10);
    const dayIdx = d.getUTCDay();
    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    list.push({
      dateStr,
      dayShort: DAY_NAMES_SHORT[dayIdx],
      dateNum: String(d.getUTCDate()),
      monthShort: monthNames[d.getUTCMonth()],
    });
  }
  return list;
}

export const BookingPage: React.FC<BookingPageProps> = ({
  preset,
  resetKey = 0,
  navigate,
}) => {
  const { data, loading, error, refreshBootstrap } = useHospital();
  const departments = data?.departments || [];
  const doctors = data?.doctors || [];
  const services = data?.services || [];
  const settings = data?.settings || {};

  const phone = settings.phone || '+91 81722 65033';
  const phoneHref = `tel:${phone.replace(/\s+/g, '')}`;
  const emergencyNotice =
    settings.emergency_notice ||
    'For medical emergencies, do not wait for an online appointment. Contact the hospital or visit the emergency department immediately.';

  const dateChoices = useMemo(() => getISTDateList(14), []);

  const [step, setStep] = useState<number>(1);
  const [departmentId, setDepartmentId] = useState<number | null>(
    preset?.departmentId ?? null
  );
  const [doctorId, setDoctorId] = useState<number | null>(
    preset?.doctorId ?? null
  );
  const [serviceId, setServiceId] = useState<number | null>(
    preset?.serviceId ?? null
  );
  const [appointmentType, setAppointmentType] = useState<'new' | 'followup'>(
    'new'
  );
  const [appointmentDate, setAppointmentDate] = useState<string>(
    dateChoices[0]?.dateStr || ''
  );
  const [userPickedDate, setUserPickedDate] = useState(false);
  const [slotTime, setSlotTime] = useState<string>('');

  const [slotSummary, setSlotSummary] = useState<SlotSummaryResponse | null>(
    null
  );
  const [summaryLoading, setSummaryLoading] = useState(false);

  const [slotState, setSlotState] = useState<SlotAvailabilityResponse | null>(
    null
  );
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  // Patient details (minimal necessary)
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [ageOrDob, setAgeOrDob] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('Kannada');
  const [reason, setReason] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [bookingResult, setBookingResult] =
    useState<AppointmentBookingResponse | null>(null);

  // Reset or apply preset whenever resetKey or preset changes
  useEffect(() => {
    setBookingResult(null);
    setSlotTime('');
    setFormError(null);
    setSlotsError(null);
    setUserPickedDate(false);
    setAppointmentDate(dateChoices[0]?.dateStr || '');

    if (preset?.departmentId) {
      setDepartmentId(preset.departmentId);
      if (preset.doctorId) {
        setDoctorId(preset.doctorId);
        setStep(3);
      } else {
        setDoctorId(null);
        setStep(2);
      }
    } else {
      setDepartmentId(null);
      setDoctorId(null);
      setStep(1);
    }
    setServiceId(preset?.serviceId ?? null);
  }, [preset, resetKey, dateChoices]);

  const selectedDept = departments.find((d) => d.id === departmentId) || null;
  const deptDoctors = useMemo(() => {
    if (!departmentId) return [];
    return doctors.filter((doc) => doc.departmentId === departmentId);
  }, [doctors, departmentId]);
  const selectedDoctor = doctors.find((d) => d.id === doctorId) || null;
  const selectedService = services.find((s) => s.id === serviceId) || null;

  const summaryByDate = useMemo(() => {
    const map = new Map<string, SlotSummaryDay>();
    for (const day of slotSummary?.days || []) {
      map.set(day.date, day);
    }
    return map;
  }, [slotSummary]);

  const goToStep = (nextStep: number) => {
    setFormError(null);
    setStep(nextStep);
  };

  // Prefetch 14-day slot summary whenever a doctor is chosen so Step 4 shows real counts
  // and automatically defaults to the earliest date with open slots.
  useEffect(() => {
    if (!doctorId || !dateChoices[0]?.dateStr) {
      setSlotSummary(null);
      return;
    }

    let cancelled = false;
    const loadSummary = async () => {
      try {
        setSummaryLoading(true);
        const res = await fetch(
          `/api/public/slots-summary?doctorId=${doctorId}&startDate=${encodeURIComponent(dateChoices[0].dateStr)}&days=14`
        );
        if (!res.ok) {
          throw new Error('Failed to load slot calendar.');
        }
        const json: SlotSummaryResponse = await res.json();
        if (cancelled) return;
        setSlotSummary(json);

        // If today/current date has 0 slots (e.g. evening after OPD hours or Sunday off),
        // automatically jump to the earliest upcoming date with open slots.
        const currentSummary = json.days.find((d) => d.date === appointmentDate);
        if (
          !userPickedDate &&
          json.nextAvailableDate &&
          (!currentSummary || currentSummary.availableCount === 0)
        ) {
          setAppointmentDate(json.nextAvailableDate);
        }
      } catch {
        if (!cancelled) {
          setSlotSummary(null);
        }
      } finally {
        if (!cancelled) {
          setSummaryLoading(false);
        }
      }
    };

    loadSummary();
    return () => {
      cancelled = true;
    };
    // Intentionally re-run only when doctorId changes or start date changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorId, dateChoices]);

  const fetchSlots = async (docId: number, date: string) => {
    try {
      setSlotsLoading(true);
      setSlotsError(null);
      const res = await fetch(
        `/api/public/slots?doctorId=${docId}&date=${encodeURIComponent(date)}`
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not load consultation slots.');
      }
      setSlotState(json);
    } catch (err: any) {
      setSlotsError(err?.message || 'Unable to check slots.');
      setSlotState(null);
    } finally {
      setSlotsLoading(false);
    }
  };

  useEffect(() => {
    if (doctorId && appointmentDate && (step === 4 || step === 5)) {
      fetchSlots(doctorId, appointmentDate);
    }
  }, [doctorId, appointmentDate, step]);

  const handlePatientStepNext = () => {
    setFormError(null);
    const digits = mobile.replace(/\D/g, '');
    const normalizedDigits = digits.length > 10 ? digits.slice(-10) : digits;
    if (fullName.trim().length < 2) {
      setFormError('Please enter the patient’s full name.');
      return;
    }
    if (normalizedDigits.length !== 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!ageOrDob.trim()) {
      setFormError('Please enter patient age or date of birth.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address or leave it blank.');
      return;
    }
    if (!consentGiven) {
      setFormError(
        'Please confirm consent to share contact details for appointment coordination.'
      );
      return;
    }
    goToStep(7);
  };

  const handleSubmitBooking = async () => {
    if (!departmentId || !doctorId || !appointmentDate || !slotTime) {
      setFormError('Please complete department, doctor, date, and slot selection.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          departmentId,
          doctorId,
          serviceId,
          appointmentType,
          appointmentDate,
          slotTime,
          fullName: fullName.trim(),
          mobile: mobile.trim(),
          email: email.trim(),
          ageOrDob: ageOrDob.trim(),
          preferredLanguage: preferredLanguage.trim(),
          reason: reason.trim(),
          consentGiven,
        }),
      });
      const json = await res.json();
      if (res.status === 409) {
        // Slot taken concurrently -> send back to Step 5 and refresh slots
        setFormError(
          json.error ||
            'That time slot was just reserved. Please pick another available slot.'
        );
        setSlotTime('');
        setStep(5);
        await fetchSlots(doctorId, appointmentDate);
        return;
      }
      if (!res.ok) {
        throw new Error(json.error || 'Unable to submit booking request.');
      }
      setBookingResult(json);
      setStep(8);
    } catch (err: any) {
      setFormError(
        err?.message || 'Submission failed. Please check your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const availableSlotsInDay = useMemo(
    () => (slotState?.slots || []).filter((s) => s.available),
    [slotState]
  );

  return (
    <div className="pt-10 pb-24 md:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Emergency Notice */}
        <div className="rounded-xl bg-[#D93030] text-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs sm:text-sm font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{emergencyNotice}</span>
          </div>
          <a
            href={phoneHref}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white text-[#D93030] text-xs font-bold whitespace-nowrap shrink-0 tabular-nums"
          >
            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{phone}</span>
          </a>
        </div>

        {/* Header */}
        <div>
          <p className="text-xs font-semibold text-[#13A89E]">
            Online Appointment Request
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#123B63] mt-1">
            Book a Doctor Appointment
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Appointment requests remain Pending until confirmed by Sahyaadri
            Hospital reception staff.
          </p>
        </div>

        {/* Selected Service Context Banner */}
        {selectedService && step < 8 && (
          <div className="rounded-xl bg-white border border-slate-200 px-4 py-3 flex items-center justify-between gap-3 text-xs">
            <span className="text-[#263445]">
              <strong className="text-[#123B63]">Consultation For Service:</strong>{' '}
              {selectedService.name}
            </span>
            <button
              type="button"
              onClick={() => setServiceId(null)}
              className="text-slate-500 hover:text-[#123B63] underline"
            >
              Clear
            </button>
          </div>
        )}

        {/* Stepper */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 overflow-x-auto">
          <ol className="flex items-center justify-between min-w-[640px] gap-2">
            {STEPS.map((label, idx) => {
              const num = idx + 1;
              const isCurrent = step === num;
              const isCompleted = step > num;
              const canJump = isCompleted && step < 8;
              return (
                <li key={label} className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!canJump}
                    onClick={() => canJump && goToStep(num)}
                    className={`flex items-center gap-2 text-xs font-semibold whitespace-nowrap ${
                      isCurrent
                        ? 'text-[#123B63]'
                        : isCompleted
                          ? 'text-[#13A89E] hover:underline cursor-pointer'
                          : 'text-slate-400 cursor-default'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] tabular-nums ${
                        isCurrent
                          ? 'bg-[#123B63] text-white'
                          : isCompleted
                            ? 'bg-[#13A89E] text-white'
                            : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {num}
                    </span>
                    <span>{label}</span>
                  </button>
                  {num < STEPS.length && (
                    <span className="text-slate-300 text-xs">/</span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 p-4 text-xs sm:text-sm text-[#D93030] font-medium"
          >
            {formError}
          </div>
        )}

        {/* Main Wizard Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
          {/* STEP 1: Select Department */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-[#123B63]">
                  Step 1: Select Medical Department
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Choose the clinical department relevant to your consultation.
                </p>
              </div>

              {loading && departments.length === 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-20 rounded-xl bg-slate-100 animate-pulse"
                    />
                  ))}
                </div>
              ) : error && departments.length === 0 ? (
                <div className="rounded-xl bg-red-50 border border-red-200 p-6 text-center space-y-3">
                  <p className="text-sm font-semibold text-[#D93030]">
                    {error}
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => refreshBootstrap()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry Loading
                    </button>
                    <a
                      href={phoneHref}
                      className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#123B63] tabular-nums"
                    >
                      Call Reception {phone}
                    </a>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {departments.map((dept) => {
                    const selected = departmentId === dept.id;
                    const docCount = doctors.filter(
                      (d) => d.departmentId === dept.id
                    ).length;
                    return (
                      <button
                        key={dept.id}
                        type="button"
                        onClick={() => {
                          setDepartmentId(dept.id);
                          setDoctorId(null);
                          setSlotTime('');
                          setUserPickedDate(false);
                          goToStep(2);
                        }}
                        className={`text-left p-4 rounded-xl border transition-colors ${
                          selected
                            ? 'border-[#123B63] bg-[#EAF5F7]'
                            : 'border-slate-200 hover:border-[#13A89E] bg-white'
                        }`}
                      >
                        <p className="text-sm font-bold text-[#123B63]">
                          {dept.name}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {docCount}{' '}
                          {docCount === 1
                            ? 'schedule available'
                            : 'schedules available'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Select Doctor */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-[#123B63]">
                    Step 2: Select Specialist ({selectedDept?.name})
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    Select a doctor to check their individual consultation
                    timings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#123B63] hover:underline"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Change Department
                </button>
              </div>

              {deptDoctors.length === 0 ? (
                <div className="rounded-xl bg-[#EAF5F7] border border-slate-200 p-6 text-center space-y-3">
                  <Stethoscope className="w-8 h-8 text-[#13A89E] mx-auto" />
                  <p className="text-sm font-semibold text-[#123B63]">
                    Online slots for {selectedDept?.name} are currently
                    coordinated via reception
                  </p>
                  <p className="text-xs text-slate-600 max-w-md mx-auto">
                    Hospital staff can confirm specialist availability for this
                    department immediately by telephone.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <a
                      href={phoneHref}
                      className="px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold tabular-nums"
                    >
                      Call Reception {phone}
                    </a>
                    <button
                      type="button"
                      onClick={() => goToStep(1)}
                      className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#123B63]"
                    >
                      Choose Another Department
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {deptDoctors.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setDoctorId(doc.id);
                        setSlotTime('');
                        setUserPickedDate(false);
                        goToStep(3);
                      }}
                      className={`text-left p-5 rounded-xl border transition-colors ${
                        doctorId === doc.id
                          ? 'border-[#123B63] bg-[#EAF5F7]'
                          : 'border-slate-200 hover:border-[#13A89E]'
                      }`}
                    >
                      <p className="text-xs font-medium text-[#13A89E]">
                        {doc.specialization}
                        {doc.isSample ? ' · Sample Schedule' : ''}
                      </p>
                      <p className="text-base font-bold text-[#123B63] mt-0.5">
                        {doc.fullName}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {doc.qualifications}
                      </p>
                      <div className="mt-3 pt-3 border-t border-slate-200/80 text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                        <span>Days: {summarizeDoctorDays(doc.schedules)}</span>
                        {doc.consultationFee !== null && (
                          <span className="tabular-nums">
                            Fee: INR {doc.consultationFee}
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Select Appointment Type */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#123B63]">
                    Step 3: Consultation Type
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    Booking with {selectedDoctor?.fullName} ({selectedDept?.name})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#123B63] hover:underline"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setAppointmentType('new');
                    goToStep(4);
                  }}
                  className={`text-left p-5 rounded-xl border transition-colors ${
                    appointmentType === 'new'
                      ? 'border-[#123B63] bg-[#EAF5F7]'
                      : 'border-slate-200 hover:border-[#13A89E]'
                  }`}
                >
                  <p className="text-base font-bold text-[#123B63]">
                    New Consultation
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    First-time outpatient visit or consultation for a new
                    concern.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAppointmentType('followup');
                    goToStep(4);
                  }}
                  className={`text-left p-5 rounded-xl border transition-colors ${
                    appointmentType === 'followup'
                      ? 'border-[#123B63] bg-[#EAF5F7]'
                      : 'border-slate-200 hover:border-[#13A89E]'
                  }`}
                >
                  <p className="text-base font-bold text-[#123B63]">
                    Follow-up Consultation
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Review visit after a prior consultation, procedure, or
                    diagnostic test.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Select Date */}
          {step === 4 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#123B63]">
                    Step 4: Select Consultation Date
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    Choose an open consultation date to view{' '}
                    {selectedDoctor?.fullName}’s available time slots.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#123B63] hover:underline"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>
              </div>

              {slotSummary?.nextAvailableDate && (
                <div className="rounded-xl bg-[#EAF5F7] border border-slate-200 px-4 py-2.5 text-xs text-[#123B63] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Earliest open OPD date:{' '}
                    <strong className="tabular-nums">
                      {slotSummary.nextAvailableDate}
                    </strong>
                  </span>
                  {appointmentDate !== slotSummary.nextAvailableDate && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserPickedDate(true);
                        setAppointmentDate(slotSummary.nextAvailableDate!);
                        setSlotTime('');
                        goToStep(5);
                      }}
                      className="font-semibold text-[#13A89E] hover:underline"
                    >
                      Select {slotSummary.nextAvailableDate}
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-3 sm:grid-cols-7 gap-2.5">
                {dateChoices.map((d) => {
                  const selected = appointmentDate === d.dateStr;
                  const dayInfo = summaryByDate.get(d.dateStr);
                  const hasSummary = Boolean(dayInfo);
                  const openCount = dayInfo?.availableCount ?? null;
                  const isClosed = hasSummary && openCount === 0;

                  return (
                    <button
                      key={d.dateStr}
                      type="button"
                      onClick={() => {
                        setUserPickedDate(true);
                        setAppointmentDate(d.dateStr);
                        setSlotTime('');
                        goToStep(5);
                      }}
                      className={`p-3 rounded-xl border text-center transition-colors ${
                        selected
                          ? 'bg-[#123B63] border-[#123B63] text-white'
                          : isClosed
                            ? 'bg-slate-50 border-slate-200 text-slate-400 hover:border-slate-300'
                            : 'bg-white border-slate-200 hover:border-[#13A89E] text-[#123B63]'
                      }`}
                    >
                      <p
                        className={`text-[11px] font-medium ${
                          selected
                            ? 'text-white/80'
                            : isClosed
                              ? 'text-slate-400'
                              : 'text-slate-500'
                        }`}
                      >
                        {d.dayShort}
                      </p>
                      <p className="text-lg font-bold tabular-nums mt-0.5">
                        {d.dateNum}
                      </p>
                      <p
                        className={`text-[11px] ${
                          selected
                            ? 'text-white/80'
                            : isClosed
                              ? 'text-slate-400'
                              : 'text-slate-500'
                        }`}
                      >
                        {d.monthShort}
                      </p>
                      <p
                        className={`text-[10px] font-semibold mt-1 tabular-nums ${
                          selected
                            ? 'text-[#7FE3DC]'
                            : summaryLoading && !hasSummary
                              ? 'text-slate-400'
                              : isClosed
                                ? 'text-slate-400'
                                : 'text-[#13A89E]'
                        }`}
                      >
                        {summaryLoading && !hasSummary
                          ? 'Checking...'
                          : openCount === null
                            ? 'Check'
                            : openCount > 0
                              ? `${openCount} slots`
                              : 'Off'}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3">
                <label
                  htmlFor="custom-date"
                  className="text-xs font-semibold text-[#123B63]"
                >
                  Or pick another date:
                </label>
                <input
                  id="custom-date"
                  type="date"
                  min={dateChoices[0]?.dateStr}
                  value={appointmentDate}
                  onChange={(e) => {
                    if (e.target.value) {
                      setUserPickedDate(true);
                      setAppointmentDate(e.target.value);
                      setSlotTime('');
                    }
                  }}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
                <button
                  type="button"
                  disabled={!appointmentDate}
                  onClick={() => goToStep(5)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold disabled:opacity-50"
                >
                  <span>Check Available Slots</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: Select Available Time Slot */}
          {step === 5 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#123B63]">
                    Step 5: Available Consultation Slots
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 tabular-nums">
                    {selectedDoctor?.fullName} · {appointmentDate}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => goToStep(4)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#123B63] hover:underline"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Change Date
                </button>
              </div>

              {slotsLoading ? (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-11 rounded-lg bg-slate-100 animate-pulse"
                    />
                  ))}
                </div>
              ) : slotsError ? (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-[#D93030] flex flex-wrap items-center justify-between gap-3">
                  <span>{slotsError}</span>
                  {doctorId && appointmentDate && (
                    <button
                      type="button"
                      onClick={() => fetchSlots(doctorId, appointmentDate)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-red-200 font-semibold text-[#D93030]"
                    >
                      Retry
                    </button>
                  )}
                </div>
              ) : !slotState ||
                slotState.slots.length === 0 ||
                availableSlotsInDay.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#EAF5F7] border border-slate-200 text-center space-y-3">
                  <Calendar className="w-7 h-7 text-[#13A89E] mx-auto" />
                  <p className="text-sm font-semibold text-[#123B63]">
                    {slotState?.unavailableReason ||
                      'All consultation slots are booked or closed for this date.'}
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-1">
                    {slotSummary?.nextAvailableDate &&
                      slotSummary.nextAvailableDate !== appointmentDate && (
                        <button
                          type="button"
                          onClick={() => {
                            setUserPickedDate(true);
                            setAppointmentDate(slotSummary.nextAvailableDate!);
                            setSlotTime('');
                          }}
                          className="px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold tabular-nums"
                        >
                          Jump to Next Open Date ({slotSummary.nextAvailableDate})
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => goToStep(4)}
                      className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-[#123B63] text-xs font-semibold"
                    >
                      Select Another Date
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                    {slotState.slots.map((slot) => {
                      const selected = slotTime === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => {
                            setSlotTime(slot.time);
                            goToStep(6);
                          }}
                          className={`py-2.5 px-3 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                            !slot.available
                              ? 'bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed'
                              : selected
                                ? 'bg-[#123B63] border-[#123B63] text-white'
                                : 'bg-white border-slate-200 text-[#123B63] hover:border-[#13A89E] hover:bg-[#EAF5F7]'
                          }`}
                        >
                          {slot.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-slate-500">
                    Crossed-out times are already reserved. Slot duration:{' '}
                    {slotState.slotDurationMinutes} minutes.
                  </p>
                </>
              )}
            </div>
          )}

          {/* STEP 6: Patient Details */}
          {step === 6 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#123B63]">
                    Step 6: Patient Contact Details
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    Provide only basic details needed for appointment
                    registration. Do not enter sensitive medical records here.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => goToStep(5)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#123B63] hover:underline"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Change Slot
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="patient-name"
                    className="block text-xs font-semibold text-[#123B63] mb-1"
                  >
                    Patient Full Name *
                  </label>
                  <input
                    id="patient-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Ramesh Gowda"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="patient-mobile"
                    className="block text-xs font-semibold text-[#123B63] mb-1"
                  >
                    Mobile Number (10 digits) *
                  </label>
                  <input
                    id="patient-mobile"
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="e.g., 9845012345"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="patient-age"
                    className="block text-xs font-semibold text-[#123B63] mb-1"
                  >
                    Age or Date of Birth *
                  </label>
                  <input
                    id="patient-age"
                    type="text"
                    required
                    value={ageOrDob}
                    onChange={(e) => setAgeOrDob(e.target.value)}
                    placeholder="e.g., 38 years or 1988-04-12"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="patient-email"
                    className="block text-xs font-semibold text-[#123B63] mb-1"
                  >
                    Email Address (Optional)
                  </label>
                  <input
                    id="patient-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="patient-lang"
                    className="block text-xs font-semibold text-[#123B63] mb-1"
                  >
                    Preferred Language (Optional)
                  </label>
                  <select
                    id="patient-lang"
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
                  >
                    <option value="Kannada">Kannada</option>
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Tamil">Tamil</option>
                    <option value="Telugu">Telugu</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="patient-reason"
                    className="block text-xs font-semibold text-[#123B63] mb-1"
                  >
                    Brief Reason for Visit (Optional)
                  </label>
                  <input
                    id="patient-reason"
                    type="text"
                    maxLength={250}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g., Routine consultation or follow-up"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#EAF5F7]/70 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="mt-1 rounded border-slate-300 text-[#123B63]"
                />
                <span className="text-xs text-[#263445] leading-relaxed">
                  I consent to Sahyaadri Multispeciality Hospital storing my
                  contact details solely to process and confirm this appointment
                  request in accordance with the{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/privacy-policy')}
                    className="underline font-semibold text-[#123B63]"
                  >
                    Privacy Policy
                  </button>
                  .
                </span>
              </label>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handlePatientStepNext}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-lg bg-[#123B63] hover:bg-[#0e2e4e] text-white text-sm font-semibold"
                >
                  <span>Review Appointment</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 7: Booking Review */}
          {step === 7 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#123B63]">
                    Step 7: Review Appointment Request
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    Please verify your details before submitting.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => goToStep(6)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#123B63] hover:underline"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Edit Details
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl bg-[#EAF5F7]/65 border border-slate-200 p-5 text-sm">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#13A89E]">
                    Consultation Summary
                  </p>
                  <p>
                    <strong className="text-[#123B63]">Department:</strong>{' '}
                    {selectedDept?.name}
                  </p>
                  <p>
                    <strong className="text-[#123B63]">Specialist:</strong>{' '}
                    {selectedDoctor?.fullName}
                  </p>
                  {selectedService && (
                    <p>
                      <strong className="text-[#123B63]">Service:</strong>{' '}
                      {selectedService.name}
                    </p>
                  )}
                  <p>
                    <strong className="text-[#123B63]">Visit Type:</strong>{' '}
                    {appointmentType === 'new'
                      ? 'New Consultation'
                      : 'Follow-up Consultation'}
                  </p>
                  <p className="tabular-nums">
                    <strong className="text-[#123B63]">Date & Time:</strong>{' '}
                    {appointmentDate} at {formatTime12h(slotTime)}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#13A89E]">
                    Patient Details
                  </p>
                  <p>
                    <strong className="text-[#123B63]">Name:</strong> {fullName}
                  </p>
                  <p className="tabular-nums">
                    <strong className="text-[#123B63]">Mobile:</strong> {mobile}
                  </p>
                  <p>
                    <strong className="text-[#123B63]">Age / DOB:</strong>{' '}
                    {ageOrDob}
                  </p>
                  {email && (
                    <p>
                      <strong className="text-[#123B63]">Email:</strong> {email}
                    </p>
                  )}
                  {preferredLanguage && (
                    <p>
                      <strong className="text-[#123B63]">Language:</strong>{' '}
                      {preferredLanguage}
                    </p>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Submitting this form reserves your requested time slot as{' '}
                  <strong>Pending</strong>. Your appointment is confirmed only
                  after hospital staff review and confirm it.
                </span>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => goToStep(6)}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitBooking}
                  className="px-6 py-2.5 rounded-lg bg-[#123B63] hover:bg-[#0e2e4e] text-white text-sm font-semibold disabled:opacity-60"
                >
                  {submitting
                    ? 'Submitting Request...'
                    : 'Submit Appointment Request'}
                </button>
              </div>
            </div>
          )}

          {/* STEP 8: Submitted Reference */}
          {step === 8 && bookingResult && (
            <div className="py-4 text-center max-w-xl mx-auto space-y-5">
              <CheckCircle2
                className="w-12 h-12 text-[#13A89E] mx-auto"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-semibold text-amber-700">
                  Status: Pending Hospital Confirmation
                </p>
                <h2 className="text-2xl font-bold text-[#123B63] mt-1">
                  Appointment Request Submitted
                </h2>
                <p className="text-sm text-slate-600 mt-2">
                  {bookingResult.message}
                </p>
              </div>

              <div className="rounded-xl bg-[#EAF5F7] border border-slate-200 p-5 space-y-2 text-sm">
                <p className="text-xs text-slate-500">
                  Booking Reference Number
                </p>
                <p className="text-2xl font-mono font-bold text-[#123B63] tracking-wide">
                  {bookingResult.referenceNumber}
                </p>
                <div className="pt-3 border-t border-slate-200/80 text-xs text-slate-700 space-y-1">
                  <p>
                    <strong>Department:</strong> {bookingResult.departmentName}
                  </p>
                  <p>
                    <strong>Specialist:</strong> {bookingResult.doctorName}
                  </p>
                  <p className="tabular-nums">
                    <strong>Requested Slot:</strong>{' '}
                    {bookingResult.appointmentDate} at{' '}
                    {formatTime12h(bookingResult.slotTime)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/track-appointment')}
                  className="px-5 py-2.5 rounded-lg bg-[#123B63] text-white text-xs font-semibold"
                >
                  Track or Modify Request
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBookingResult(null);
                    setSlotTime('');
                    setUserPickedDate(false);
                    setDepartmentId(null);
                    setDoctorId(null);
                    setServiceId(null);
                    goToStep(1);
                  }}
                  className="px-5 py-2.5 rounded-lg border border-slate-300 text-[#123B63] text-xs font-semibold"
                >
                  Book Another Appointment
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
