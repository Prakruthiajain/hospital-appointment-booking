import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  Download,
  Eye,
  Pencil,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import {
  formatTime12h,
  getStatusLabel,
  getStatusStyle,
} from '../../lib/formatters';
import type {
  AdminAppointment,
  Department,
  Doctor,
  SlotOption,
} from '../../types/hospital';
import { ConfirmModal } from '../../components/ConfirmModal';

interface AdminAppointmentsTabProps {
  appointments: AdminAppointment[];
  doctors: Doctor[];
  departments: Department[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

const STATUS_FILTERS = [
  { id: 'all', label: 'All Bookings' },
  { id: 'pending', label: 'Pending' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'rescheduled', label: 'Rescheduled' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'no_show', label: 'No-Show' },
];

export const AdminAppointmentsTab: React.FC<AdminAppointmentsTabProps> = ({
  appointments,
  doctors,
  departments,
  onRefresh,
  onNotify,
}) => {
  const { getIdToken } = useHospital();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [docFilter, setDocFilter] = useState('all');

  const [busyId, setBusyId] = useState<number | null>(null);
  const [syncingSupabase, setSyncingSupabase] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<AdminAppointment | null>(
    null
  );
  const [viewTarget, setViewTarget] = useState<AdminAppointment | null>(null);

  // Reschedule Modal state
  const [rescheduleTarget, setRescheduleTarget] =
    useState<AdminAppointment | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newSlot, setNewSlot] = useState('');
  const [availSlots, setAvailSlots] = useState<SlotOption[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [adminNote, setAdminNote] = useState('');

  // Full Edit Modal state
  const [editTarget, setEditTarget] = useState<AdminAppointment | null>(null);
  const [editForm, setEditForm] = useState({
    patientName: '',
    patientMobile: '',
    patientEmail: '',
    patientAgeOrDob: '',
    preferredLanguage: '',
    departmentId: 0,
    doctorId: 0,
    appointmentType: 'new' as 'new' | 'followup',
    appointmentDate: '',
    slotTime: '',
    status: 'pending',
    reason: '',
    adminNotes: '',
  });
  const [editSlots, setEditSlots] = useState<SlotOption[]>([]);
  const [editSlotsLoading, setEditSlotsLoading] = useState(false);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: appointments.length };
    for (const a of appointments) {
      counts[a.status] = (counts[a.status] || 0) + 1;
    }
    return counts;
  }, [appointments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (dateFilter && a.appointmentDate !== dateFilter) return false;
      if (deptFilter !== 'all' && a.departmentId !== Number(deptFilter))
        return false;
      if (docFilter !== 'all' && a.doctorId !== Number(docFilter)) return false;
      if (q) {
        const hay =
          `${a.referenceNumber} ${a.patientName} ${a.patientMobile} ${a.doctorName} ${a.departmentName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    appointments,
    search,
    statusFilter,
    dateFilter,
    deptFilter,
    docFilter,
  ]);

  const editDeptDoctors = useMemo(() => {
    if (!editForm.departmentId) return doctors;
    return doctors.filter((d) => d.departmentId === editForm.departmentId);
  }, [doctors, editForm.departmentId]);

  const updateAppointment = async (
    id: number,
    payload: {
      status: string;
      departmentId?: number;
      doctorId?: number;
      appointmentType?: 'new' | 'followup';
      appointmentDate?: string;
      slotTime?: string;
      reason?: string;
      adminNotes?: string;
      patientName?: string;
      patientMobile?: string;
      patientEmail?: string;
      patientAgeOrDob?: string;
      preferredLanguage?: string;
    }
  ) => {
    setBusyId(id);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/appointments/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to update appointment.');
      }
      onNotify(`Appointment ${json.appointment.referenceNumber} updated.`);
      await onRefresh();
      return true;
    } catch (err: any) {
      onNotify(err?.message || 'Update failed.', true);
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const loadSlots = async (
    doctorId: number,
    dateStr: string,
    setter: (slots: SlotOption[]) => void,
    loadingSetter: (v: boolean) => void
  ) => {
    loadingSetter(true);
    try {
      const res = await fetch(
        `/api/public/slots?doctorId=${doctorId}&date=${encodeURIComponent(dateStr)}`
      );
      const json = await res.json();
      setter(json.slots || []);
    } catch {
      setter([]);
    } finally {
      loadingSetter(false);
    }
  };

  const openReschedule = async (appt: AdminAppointment) => {
    setRescheduleTarget(appt);
    setNewDate(appt.appointmentDate);
    setNewSlot('');
    setAdminNote(appt.adminNotes || '');
    await loadSlots(
      appt.doctorId,
      appt.appointmentDate,
      setAvailSlots,
      setSlotsLoading
    );
  };

  const openEditModal = async (appt: AdminAppointment) => {
    setEditTarget(appt);
    setEditForm({
      patientName: appt.patientName,
      patientMobile: appt.patientMobile,
      patientEmail: appt.patientEmail || '',
      patientAgeOrDob: appt.patientAgeOrDob,
      preferredLanguage: appt.patientLanguage || 'Kannada',
      departmentId: appt.departmentId,
      doctorId: appt.doctorId,
      appointmentType: appt.appointmentType === 'followup' ? 'followup' : 'new',
      appointmentDate: appt.appointmentDate,
      slotTime: appt.slotTime,
      status: appt.status,
      reason: appt.reason || '',
      adminNotes: appt.adminNotes || '',
    });
    await loadSlots(
      appt.doctorId,
      appt.appointmentDate,
      setEditSlots,
      setEditSlotsLoading
    );
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    const ok = await updateAppointment(editTarget.id, {
      status: editForm.status,
      departmentId: editForm.departmentId,
      doctorId: editForm.doctorId,
      appointmentType: editForm.appointmentType,
      appointmentDate: editForm.appointmentDate,
      slotTime: editForm.slotTime,
      reason: editForm.reason.trim(),
      adminNotes: editForm.adminNotes.trim(),
      patientName: editForm.patientName.trim(),
      patientMobile: editForm.patientMobile.trim(),
      patientEmail: editForm.patientEmail.trim(),
      patientAgeOrDob: editForm.patientAgeOrDob.trim(),
      preferredLanguage: editForm.preferredLanguage.trim(),
    });
    if (ok) {
      setEditTarget(null);
    }
  };

  const handleExportCsv = async () => {
    try {
      const token = await getIdToken();
      const res = await fetch('/api/admin/appointments/export', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'sahyaadri-appointments.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      onNotify('Appointment report exported.');
    } catch (err: any) {
      onNotify(err?.message || 'Could not export CSV.', true);
    }
  };

  const handleSyncSupabase = async () => {
    setSyncingSupabase(true);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/admin/integrations/supabase/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Sync failed.');
      }
      onNotify(`Synced ${json.synced} appointment records to Supabase.`);
    } catch (err: any) {
      onNotify(err?.message || 'Unable to sync appointments.', true);
    } finally {
      setSyncingSupabase(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#123B63]">
            Appointment Management
          </h2>
          <p className="text-xs text-slate-500">
            View, confirm, edit, reschedule, cancel, or export patient bookings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncingSupabase}
            onClick={handleSyncSupabase}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-[#123B63] text-xs font-semibold hover:border-[#13A89E] disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${syncingSupabase ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{syncingSupabase ? 'Syncing...' : 'Sync to Supabase'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold hover:bg-[#0e2e4e]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV Report</span>
          </button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((st) => {
          const active = statusFilter === st.id;
          const count = statusCounts[st.id] || 0;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors tabular-nums ${
                active
                  ? 'bg-[#123B63] border-[#123B63] text-white'
                  : 'bg-white border-slate-200 text-[#263445] hover:border-[#13A89E]'
              }`}
            >
              {st.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ref, patient, mobile..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs"
          />
        </div>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs"
        />

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        <select
          value={docFilter}
          onChange={(e) => setDocFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Doctors</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.fullName}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No appointments match the current filter.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">Reference & Patient</th>
                <th className="py-3 px-4">Department & Doctor</th>
                <th className="py-3 px-4">Date & Slot</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => setViewTarget(a)}
                      className="font-mono font-semibold text-[#123B63] hover:text-[#13A89E] hover:underline"
                    >
                      {a.referenceNumber}
                    </button>
                    <p className="font-semibold text-[#263445] mt-0.5">
                      {a.patientName} ({a.patientAgeOrDob})
                    </p>
                    <p className="text-slate-500 tabular-nums">
                      {a.patientMobile}
                      {a.patientLanguage ? ` · ${a.patientLanguage}` : ''}
                    </p>
                    {a.patientActionRequest && (
                      <p className="mt-1 text-[11px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded inline-block">
                        Patient requested:{' '}
                        {a.patientActionRequest === 'cancel_requested'
                          ? 'Cancellation'
                          : 'Reschedule'}
                        {a.patientActionNote ? ` (${a.patientActionNote})` : ''}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-[#123B63]">
                      {a.doctorName}
                    </p>
                    <p className="text-slate-500">{a.departmentName}</p>
                    <p className="text-[11px] text-slate-400 capitalize">
                      {a.appointmentType} consultation
                    </p>
                  </td>
                  <td className="py-3 px-4 tabular-nums">
                    <p className="font-semibold text-[#123B63]">
                      {a.appointmentDate}
                    </p>
                    <p className="text-slate-600">{formatTime12h(a.slotTime)}</p>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-md border text-[11px] font-semibold ${getStatusStyle(
                        a.status
                      )}`}
                    >
                      {getStatusLabel(a.status)}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewTarget(a)}
                        title="View booking details"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
                      >
                        <Eye className="w-3 h-3" />
                        <span>View</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === a.id}
                        onClick={() => openEditModal(a)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 text-[#123B63] font-semibold hover:bg-[#EAF5F7]"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      {a.status === 'pending' && (
                        <button
                          type="button"
                          disabled={busyId === a.id}
                          onClick={() =>
                            updateAppointment(a.id, { status: 'confirmed' })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#13A89E] text-white font-semibold hover:bg-[#0f8f86]"
                        >
                          <Check className="w-3 h-3" />
                          <span>Confirm</span>
                        </button>
                      )}
                      {!['cancelled', 'completed'].includes(a.status) && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === a.id}
                            onClick={() => openReschedule(a)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 text-[#123B63] font-semibold hover:bg-slate-50"
                          >
                            <CalendarClock className="w-3 h-3" />
                            <span>Reschedule</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === a.id}
                            onClick={() =>
                              updateAppointment(a.id, { status: 'completed' })
                            }
                            className="px-2.5 py-1.5 rounded-md border border-slate-300 text-emerald-700 font-semibold hover:bg-emerald-50"
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            disabled={busyId === a.id}
                            onClick={() => setCancelTarget(a)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-200 text-[#D93030] font-semibold hover:bg-red-50"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Cancel</span>
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Cancel Confirmation Modal */}
      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Appointment"
        description={`Are you sure you want to cancel appointment ${cancelTarget?.referenceNumber} for ${cancelTarget?.patientName}? This frees the consultation slot for other patients.`}
        confirmLabel="Cancel Appointment"
        loading={busyId === cancelTarget?.id}
        onCancel={() => setCancelTarget(null)}
        onConfirm={async () => {
          if (!cancelTarget) return;
          await updateAppointment(cancelTarget.id, {
            status: 'cancelled',
            adminNotes: 'Cancelled by hospital staff',
          });
          setCancelTarget(null);
        }}
      />

      {/* View Booking Details Modal */}
      {viewTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#123B63]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-[#13A89E]">
                  {viewTarget.referenceNumber}
                </p>
                <h3 className="text-lg font-bold text-[#123B63]">
                  {viewTarget.patientName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-[#EAF5F7]/60 border border-slate-200 rounded-xl p-4">
              <div>
                <p className="text-slate-500">Mobile</p>
                <p className="font-semibold text-[#123B63] tabular-nums">
                  {viewTarget.patientMobile}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Age / DOB</p>
                <p className="font-semibold text-[#123B63]">
                  {viewTarget.patientAgeOrDob}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Email</p>
                <p className="font-semibold text-[#123B63] break-all">
                  {viewTarget.patientEmail || 'Not provided'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Preferred Language</p>
                <p className="font-semibold text-[#123B63]">
                  {viewTarget.patientLanguage || 'Not specified'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Department</p>
                <p className="font-semibold text-[#123B63]">
                  {viewTarget.departmentName}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Doctor</p>
                <p className="font-semibold text-[#123B63]">
                  {viewTarget.doctorName}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Date & Slot</p>
                <p className="font-semibold text-[#123B63] tabular-nums">
                  {viewTarget.appointmentDate} ·{' '}
                  {formatTime12h(viewTarget.slotTime)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Status</p>
                <p className="font-semibold text-[#123B63]">
                  {getStatusLabel(viewTarget.status)}
                </p>
              </div>
            </div>

            {viewTarget.reason && (
              <div className="text-xs">
                <p className="font-semibold text-[#123B63]">Reason for Visit</p>
                <p className="text-slate-600 mt-0.5">{viewTarget.reason}</p>
              </div>
            )}

            {viewTarget.adminNotes && (
              <div className="text-xs">
                <p className="font-semibold text-[#123B63]">Staff Notes</p>
                <p className="text-slate-600 mt-0.5">{viewTarget.adminNotes}</p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const target = viewTarget;
                  setViewTarget(null);
                  openEditModal(target);
                }}
                className="px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold"
              >
                Edit Booking
              </button>
              <button
                type="button"
                onClick={() => setViewTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Edit Appointment Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#123B63]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-[#13A89E]">
                  Edit Appointment · {editTarget.referenceNumber}
                </p>
                <h3 className="text-lg font-bold text-[#123B63]">
                  Update Patient & Consultation Details
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Patient Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={editForm.patientName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, patientName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Mobile Number (10 digits) *
                </label>
                <input
                  type="tel"
                  required
                  value={editForm.patientMobile}
                  onChange={(e) =>
                    setEditForm({ ...editForm, patientMobile: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Age / Date of Birth *
                </label>
                <input
                  type="text"
                  required
                  value={editForm.patientAgeOrDob}
                  onChange={(e) =>
                    setEditForm({ ...editForm, patientAgeOrDob: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={editForm.patientEmail}
                  onChange={(e) =>
                    setEditForm({ ...editForm, patientEmail: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Department
                </label>
                <select
                  value={editForm.departmentId}
                  onChange={(e) => {
                    const deptId = Number(e.target.value);
                    const firstDoc =
                      doctors.find((d) => d.departmentId === deptId)?.id ??
                      editForm.doctorId;
                    setEditForm({
                      ...editForm,
                      departmentId: deptId,
                      doctorId: firstDoc,
                    });
                    if (firstDoc && editForm.appointmentDate) {
                      loadSlots(
                        firstDoc,
                        editForm.appointmentDate,
                        setEditSlots,
                        setEditSlotsLoading
                      );
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Assigned Doctor
                </label>
                <select
                  value={editForm.doctorId}
                  onChange={(e) => {
                    const docId = Number(e.target.value);
                    setEditForm({ ...editForm, doctorId: docId });
                    if (docId && editForm.appointmentDate) {
                      loadSlots(
                        docId,
                        editForm.appointmentDate,
                        setEditSlots,
                        setEditSlotsLoading
                      );
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {editDeptDoctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Appointment Date
                </label>
                <input
                  type="date"
                  required
                  value={editForm.appointmentDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEditForm({ ...editForm, appointmentDate: val });
                    if (val && editForm.doctorId) {
                      loadSlots(
                        editForm.doctorId,
                        val,
                        setEditSlots,
                        setEditSlotsLoading
                      );
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Time Slot
                </label>
                {editSlotsLoading ? (
                  <p className="text-xs text-slate-500 py-2">Loading slots...</p>
                ) : (
                  <select
                    value={editForm.slotTime}
                    onChange={(e) =>
                      setEditForm({ ...editForm, slotTime: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white tabular-nums"
                  >
                    {editTarget.doctorId === editForm.doctorId &&
                      editTarget.appointmentDate === editForm.appointmentDate &&
                      !editSlots.some((s) => s.time === editTarget.slotTime) && (
                        <option value={editTarget.slotTime}>
                          {formatTime12h(editTarget.slotTime)} (Current)
                        </option>
                      )}
                    {editSlots
                      .filter(
                        (s) =>
                          s.available ||
                          (s.time === editTarget.slotTime &&
                            editTarget.doctorId === editForm.doctorId &&
                            editTarget.appointmentDate ===
                              editForm.appointmentDate)
                      )
                      .map((s) => (
                        <option key={s.time} value={s.time}>
                          {s.label}
                          {s.time === editTarget.slotTime &&
                          editTarget.doctorId === editForm.doctorId &&
                          editTarget.appointmentDate ===
                            editForm.appointmentDate
                            ? ' (Current)'
                            : ''}
                        </option>
                      ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Booking Status
                </label>
                <select
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm({ ...editForm, status: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="pending">Pending Confirmation</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="rescheduled">Rescheduled</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="no_show">No-Show</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Consultation Type
                </label>
                <select
                  value={editForm.appointmentType}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      appointmentType:
                        e.target.value === 'followup' ? 'followup' : 'new',
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="new">New Consultation</option>
                  <option value="followup">Follow-up Consultation</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Preferred Language
                </label>
                <input
                  type="text"
                  value={editForm.preferredLanguage}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      preferredLanguage: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Reason for Visit
                </label>
                <input
                  type="text"
                  value={editForm.reason}
                  onChange={(e) =>
                    setEditForm({ ...editForm, reason: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-semibold text-[#123B63] mb-1">
                Staff / Reception Notes
              </label>
              <textarea
                rows={2}
                value={editForm.adminNotes}
                onChange={(e) =>
                  setEditForm({ ...editForm, adminNotes: e.target.value })
                }
                placeholder="Internal staff or reception instructions..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={busyId === editTarget.id}
                className="px-5 py-2 rounded-lg bg-[#123B63] hover:bg-[#0e2e4e] text-white text-xs font-semibold disabled:opacity-60"
              >
                {busyId === editTarget.id ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#123B63]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-[#123B63]">
              Reschedule {rescheduleTarget.referenceNumber}
            </h3>
            <p className="text-xs text-slate-600">
              Patient: {rescheduleTarget.patientName} · Doctor:{' '}
              {rescheduleTarget.doctorName}
            </p>

            <div>
              <label className="block text-xs font-semibold text-[#123B63] mb-1">
                New Date
              </label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => {
                  setNewDate(e.target.value);
                  setNewSlot('');
                  if (e.target.value) {
                    loadSlots(
                      rescheduleTarget.doctorId,
                      e.target.value,
                      setAvailSlots,
                      setSlotsLoading
                    );
                  }
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123B63] mb-1">
                Available Time Slots
              </label>
              {slotsLoading ? (
                <p className="text-xs text-slate-500">Checking slots...</p>
              ) : availSlots.filter((s) => s.available).length === 0 ? (
                <p className="text-xs text-[#D93030]">
                  No available slots on {newDate}.
                </p>
              ) : (
                <div className="grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto">
                  {availSlots
                    .filter((s) => s.available)
                    .map((s) => (
                      <button
                        key={s.time}
                        type="button"
                        onClick={() => setNewSlot(s.time)}
                        className={`py-1.5 px-2 rounded-md border text-xs font-semibold tabular-nums ${
                          newSlot === s.time
                            ? 'bg-[#123B63] text-white border-[#123B63]'
                            : 'bg-white border-slate-200 text-[#123B63]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123B63] mb-1">
                Staff Note (Optional)
              </label>
              <input
                type="text"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Reason for reschedule..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!newDate || !newSlot || busyId === rescheduleTarget.id}
                onClick={async () => {
                  await updateAppointment(rescheduleTarget.id, {
                    status: 'rescheduled',
                    appointmentDate: newDate,
                    slotTime: newSlot,
                    adminNotes: adminNote || 'Rescheduled by hospital staff',
                  });
                  setRescheduleTarget(null);
                }}
                className="px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold disabled:opacity-50"
              >
                Confirm Reschedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
