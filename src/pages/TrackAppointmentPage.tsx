import React, { useState } from 'react';
import { CalendarClock, CheckCircle2, Search } from 'lucide-react';
import {
  formatTime12h,
  getStatusLabel,
  getStatusStyle,
} from '../lib/formatters';
import type { TrackedAppointment } from '../types/hospital';

export const TrackAppointmentPage: React.FC = () => {
  const [refInput, setRefInput] = useState('');
  const [mobileInput, setMobileInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appointment, setAppointment] = useState<TrackedAppointment | null>(
    null
  );

  const [actionType, setActionType] = useState<
    'cancel_requested' | 'reschedule_requested' | null
  >(null);
  const [actionNote, setActionNote] = useState('');
  const [actionSubmitting, setActionSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setActionMessage(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/appointments/track?ref=${encodeURIComponent(
          refInput.trim()
        )}&mobile=${encodeURIComponent(mobileInput.trim())}`
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not find appointment.');
      }
      setAppointment(json);
    } catch (err: any) {
      setAppointment(null);
      setError(err?.message || 'Unable to verify appointment.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appointment || !actionType) return;
    setActionSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/appointments/request-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceNumber: appointment.referenceNumber,
          mobile: mobileInput.trim(),
          action: actionType,
          note: actionNote.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Unable to submit request.');
      }
      setActionMessage(json.message);
      setActionType(null);
      setActionNote('');
      // Refresh tracked state
      const refreshRes = await fetch(
        `/api/appointments/track?ref=${encodeURIComponent(
          appointment.referenceNumber
        )}&mobile=${encodeURIComponent(mobileInput.trim())}`
      );
      if (refreshRes.ok) {
        setAppointment(await refreshRes.json());
      }
    } catch (err: any) {
      setError(err?.message || 'Action request failed.');
    } finally {
      setActionSubmitting(false);
    }
  };

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <p className="text-xs font-semibold text-[#13A89E]">
            Patient Self-Service
          </p>
          <h1 className="text-3xl font-bold text-[#123B63] mt-1">
            Track or Modify Appointment
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            Enter your booking reference number and registered 10-digit mobile
            number to check confirmation status or request a cancellation or
            reschedule.
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="track-ref"
                className="block text-xs font-semibold text-[#123B63] mb-1"
              >
                Booking Reference Number *
              </label>
              <input
                id="track-ref"
                type="text"
                required
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                placeholder="e.g., SMH-20261205-4812"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
              />
            </div>

            <div>
              <label
                htmlFor="track-mobile"
                className="block text-xs font-semibold text-[#123B63] mb-1"
              >
                Registered Mobile Number *
              </label>
              <input
                id="track-mobile"
                type="tel"
                required
                value={mobileInput}
                onChange={(e) => setMobileInput(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#123B63] hover:bg-[#0e2e4e] text-white text-sm font-semibold disabled:opacity-60"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>{loading ? 'Checking...' : 'Check Status'}</span>
          </button>
        </form>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-[#D93030]"
          >
            {error}
          </div>
        )}

        {actionMessage && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionMessage}</span>
          </div>
        )}

        {appointment && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-mono text-slate-500">
                  Ref: {appointment.referenceNumber}
                </p>
                <h2 className="text-xl font-bold text-[#123B63] mt-0.5">
                  {appointment.patientName}
                </h2>
                <p className="text-sm text-slate-600">
                  {appointment.doctorName} · {appointment.departmentName}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-lg border text-xs font-semibold ${getStatusStyle(
                  appointment.status
                )}`}
              >
                {getStatusLabel(appointment.status)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Appointment Date</p>
                <p className="font-semibold text-[#123B63] tabular-nums mt-0.5">
                  {appointment.appointmentDate}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Time Slot</p>
                <p className="font-semibold text-[#123B63] tabular-nums mt-0.5">
                  {formatTime12h(appointment.slotTime)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Consultation Type</p>
                <p className="font-semibold text-[#123B63] capitalize mt-0.5">
                  {appointment.appointmentType}
                </p>
              </div>
            </div>

            {appointment.patientActionRequest && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900">
                <strong>Pending Request:</strong>{' '}
                {appointment.patientActionRequest === 'cancel_requested'
                  ? 'Cancellation requested'
                  : 'Reschedule requested'}
                {appointment.patientActionNote
                  ? ` — "${appointment.patientActionNote}"`
                  : ''}
              </div>
            )}

            {!['cancelled', 'completed'].includes(appointment.status) && (
              <div className="pt-2 space-y-3">
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setActionType('reschedule_requested')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#123B63] hover:bg-[#EAF5F7]"
                  >
                    <CalendarClock className="w-4 h-4" />
                    <span>Request Reschedule</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionType('cancel_requested')}
                    className="px-4 py-2 rounded-lg border border-red-200 text-xs font-semibold text-[#D93030] hover:bg-red-50"
                  >
                    Request Cancellation
                  </button>
                </div>

                {actionType && (
                  <form
                    onSubmit={handleRequestAction}
                    className="p-4 rounded-xl bg-[#EAF5F7]/70 border border-slate-200 space-y-3"
                  >
                    <p className="text-xs font-bold text-[#123B63]">
                      {actionType === 'cancel_requested'
                        ? 'Submit Cancellation Request'
                        : 'Submit Reschedule Request (Please mention preferred new date/time)'}
                    </p>
                    <textarea
                      rows={2}
                      value={actionNote}
                      onChange={(e) => setActionNote(e.target.value)}
                      placeholder="Optional note for hospital reception..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={actionSubmitting}
                        className="px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold"
                      >
                        {actionSubmitting ? 'Sending...' : 'Send Request'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActionType(null)}
                        className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 bg-white"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Status History */}
            {appointment.history.length > 0 && (
              <div className="pt-4 border-t border-slate-200 space-y-2">
                <h3 className="text-xs font-bold text-[#123B63]">
                  Status Timeline
                </h3>
                <ul className="space-y-2">
                  {appointment.history.map((h, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-slate-600 flex items-start justify-between gap-4"
                    >
                      <span>
                        <strong className="text-[#123B63] capitalize">
                          {h.toStatus}:
                        </strong>{' '}
                        {h.note}
                      </span>
                      <span className="text-slate-400 tabular-nums shrink-0">
                        {new Date(h.createdAt).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
