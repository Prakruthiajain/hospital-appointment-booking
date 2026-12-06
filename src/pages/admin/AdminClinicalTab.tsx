import React, { useState } from 'react';
import { CalendarOff, Plus, Trash2 } from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import { DAY_NAMES_FULL } from '../../lib/formatters';
import type {
  Department,
  Doctor,
  DoctorLeave,
  DoctorSchedule,
  ServiceItem,
} from '../../types/hospital';
import { AdminImageUpload } from '../../components/AdminImageUpload';
import { ConfirmModal } from '../../components/ConfirmModal';

interface AdminClinicalTabProps {
  section: 'doctors' | 'leaves' | 'departments' | 'services';
  doctors: Doctor[];
  schedules: DoctorSchedule[];
  leaves: DoctorLeave[];
  departments: Department[];
  services: ServiceItem[];
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const AdminClinicalTab: React.FC<AdminClinicalTabProps> = ({
  section,
  doctors,
  schedules,
  leaves,
  departments,
  services,
  isAdmin,
  onRefresh,
  onNotify,
}) => {
  const { getIdToken } = useHospital();

  // Doctor Modal
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [showDocForm, setShowDocForm] = useState(false);
  const [docForm, setDocForm] = useState({
    fullName: '',
    qualifications: '',
    specialization: '',
    departmentId: departments[0]?.id || 1,
    experienceYears: '',
    consultationFee: '',
    languagesSpoken: 'English, Kannada',
    biography: '',
    photoUrl: '',
    isVerified: true,
    isActive: true,
  });

  // Schedule Editor Modal
  const [schedDoctor, setSchedDoctor] = useState<Doctor | null>(null);
  const [schedRows, setSchedRows] = useState<
    Array<{
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      breakStart: string;
      breakEnd: string;
      slotDurationMinutes: number;
      isActive: boolean;
    }>
  >([]);

  // Leave Form
  const [leaveForm, setLeaveForm] = useState({
    doctorId: '',
    leaveDate: '',
    endDate: '',
    reason: '',
    isHospitalHoliday: false,
  });

  // Department Form
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [showDeptForm, setShowDeptForm] = useState(false);
  const [deptForm, setDeptForm] = useState({
    name: '',
    description: '',
    iconName: 'Stethoscope',
    imageUrl: '',
    isConfirmed: true,
    isActive: true,
    displayOrder: 20,
  });

  // Service Form
  const [editingService, setEditingService] = useState<ServiceItem | null>(
    null
  );
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [serviceForm, setServiceForm] = useState({
    name: '',
    category: 'surgical' as ServiceItem['category'],
    description: '',
    departmentId: '',
    doctorId: '',
    estimatedDurationMinutes: '',
    priceInr: '',
    requiresConsultation: true,
    requiresDoctorApproval: false,
    isBookable: true,
    isActive: true,
  });

  // Confirm modal
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    action: () => Promise<void>;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = await getIdToken();
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || 'Operation failed.');
    return json;
  };

  // Doctor handlers
  const openCreateDoctor = () => {
    setEditingDoctor(null);
    setDocForm({
      fullName: '',
      qualifications: '',
      specialization: '',
      departmentId: departments[0]?.id || 1,
      experienceYears: '',
      consultationFee: '',
      languagesSpoken: 'English, Kannada',
      biography: '',
      photoUrl: '',
      isVerified: true,
      isActive: true,
    });
    setShowDocForm(true);
  };

  const openEditDoctor = (doc: Doctor) => {
    setEditingDoctor(doc);
    setDocForm({
      fullName: doc.fullName,
      qualifications: doc.qualifications,
      specialization: doc.specialization,
      departmentId: doc.departmentId,
      experienceYears:
        doc.experienceYears !== null ? String(doc.experienceYears) : '',
      consultationFee:
        doc.consultationFee !== null ? String(doc.consultationFee) : '',
      languagesSpoken: doc.languagesSpoken,
      biography: doc.biography,
      photoUrl: doc.photoUrl || '',
      isVerified: doc.isVerified,
      isActive: doc.isActive,
    });
    setShowDocForm(true);
  };

  const saveDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        fullName: docForm.fullName,
        qualifications: docForm.qualifications,
        specialization: docForm.specialization,
        departmentId: Number(docForm.departmentId),
        experienceYears: docForm.experienceYears
          ? Number(docForm.experienceYears)
          : null,
        consultationFee: docForm.consultationFee
          ? Number(docForm.consultationFee)
          : null,
        languagesSpoken: docForm.languagesSpoken,
        biography: docForm.biography,
        photoUrl: docForm.photoUrl || null,
        isVerified: docForm.isVerified,
        isSample: editingDoctor ? false : false,
        isActive: docForm.isActive,
      };
      if (editingDoctor) {
        await authFetch(`/api/admin/doctors/${editingDoctor.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onNotify('Doctor profile updated.');
      } else {
        await authFetch('/api/admin/doctors', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onNotify('Doctor profile added with default Mon–Sat schedule.');
      }
      setShowDocForm(false);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Unable to save doctor.', true);
    } finally {
      setBusy(false);
    }
  };

  const openScheduleEditor = (doc: Doctor) => {
    setSchedDoctor(doc);
    const existing = schedules.filter((s) => s.doctorId === doc.id);
    const rows = DAY_NAMES_FULL.map((_, dayIdx) => {
      const found = existing.find((s) => s.dayOfWeek === dayIdx);
      return {
        dayOfWeek: dayIdx,
        startTime: found?.startTime || '09:30',
        endTime: found?.endTime || '17:30',
        breakStart: found?.breakStart || '13:00',
        breakEnd: found?.breakEnd || '14:30',
        slotDurationMinutes: found?.slotDurationMinutes || 15,
        isActive: found ? found.isActive : dayIdx >= 1 && dayIdx <= 6,
      };
    });
    setSchedRows(rows);
  };

  const saveSchedule = async () => {
    if (!schedDoctor) return;
    setBusy(true);
    try {
      await authFetch(`/api/admin/doctors/${schedDoctor.id}/schedules`, {
        method: 'PUT',
        body: JSON.stringify({ schedules: schedRows }),
      });
      onNotify(`Consultation schedule updated for ${schedDoctor.fullName}.`);
      setSchedDoctor(null);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to save schedule.', true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* DOCTORS & SCHEDULES */}
      {section === 'doctors' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#123B63]">
                Doctors & Consultation Schedules
              </h2>
              <p className="text-xs text-slate-500">
                Manage verified specialist profiles, fees, photos, and weekly
                OPD slot timings.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {isAdmin && doctors.some((d) => d.isSample) && (
                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      title: 'Remove Sample OPD Profiles',
                      description:
                        'Remove all development sample OPD profiles? Any sample doctor with historical appointments will be deactivated instead.',
                      action: async () => {
                        await authFetch('/api/admin/doctors/samples', {
                          method: 'DELETE',
                        });
                        onNotify('Sample profiles cleared.');
                        await onRefresh();
                      },
                    })
                  }
                  className="px-3.5 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold"
                >
                  Remove Sample Profiles
                </button>
              )}
              <button
                type="button"
                onClick={openCreateDoctor}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Add Doctor</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {doctors.map((doc) => {
              const deptName =
                departments.find((d) => d.id === doc.departmentId)?.name ||
                'Department';
              return (
                <div
                  key={doc.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    {doc.photoUrl ? (
                      <img
                        src={doc.photoUrl}
                        alt={doc.fullName}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-[#EAF5F7] flex items-center justify-center font-bold text-[#123B63]">
                        {doc.fullName.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-[#13A89E] font-medium">
                        {deptName}
                        {doc.isSample ? ' · Sample Preview' : ''}
                        {!doc.isActive ? ' · Inactive' : ''}
                      </p>
                      <h3 className="text-sm font-bold text-[#123B63]">
                        {doc.fullName}
                      </h3>
                      <p className="text-xs text-slate-600">
                        {doc.qualifications}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openEditDoctor(doc)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#123B63]"
                    >
                      Edit Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => openScheduleEditor(doc)}
                      className="px-3 py-1.5 rounded-lg bg-[#EAF5F7] text-xs font-semibold text-[#123B63]"
                    >
                      Configure Schedule
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: 'Delete Doctor Profile',
                            description: `Remove ${doc.fullName}? If appointments exist, the doctor will be deactivated to preserve clinical records.`,
                            action: async () => {
                              await authFetch(`/api/admin/doctors/${doc.id}`, {
                                method: 'DELETE',
                              });
                              onNotify('Doctor profile updated.');
                              await onRefresh();
                            },
                          })
                        }
                        className="px-3 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-[#D93030]"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* LEAVES & BLOCKED DATES */}
      {section === 'leaves' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-bold text-[#123B63]">
              Doctor Leaves & Blocked Hospital Holidays
            </h2>
            <p className="text-xs text-slate-500">
              Any configured leave or hospital holiday automatically blocks
              online slot availability for those dates.
            </p>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                await authFetch('/api/admin/leaves', {
                  method: 'POST',
                  body: JSON.stringify({
                    doctorId: leaveForm.isHospitalHoliday
                      ? null
                      : Number(leaveForm.doctorId),
                    leaveDate: leaveForm.leaveDate,
                    endDate: leaveForm.endDate || null,
                    reason: leaveForm.reason,
                    isHospitalHoliday: leaveForm.isHospitalHoliday,
                  }),
                });
                setLeaveForm({
                  doctorId: '',
                  leaveDate: '',
                  endDate: '',
                  reason: '',
                  isHospitalHoliday: false,
                });
                onNotify('Leave / blocked date saved.');
                await onRefresh();
              } catch (err: any) {
                onNotify(err?.message || 'Failed to save leave.', true);
              } finally {
                setBusy(false);
              }
            }}
            className="bg-white rounded-xl border border-slate-200 p-5 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#123B63] sm:col-span-2 lg:col-span-4">
                <input
                  type="checkbox"
                  checked={leaveForm.isHospitalHoliday}
                  onChange={(e) =>
                    setLeaveForm((f) => ({
                      ...f,
                      isHospitalHoliday: e.target.checked,
                    }))
                  }
                />
                <span>Apply as Hospital-Wide OPD Holiday (All Doctors)</span>
              </label>

              {!leaveForm.isHospitalHoliday && (
                <select
                  required
                  value={leaveForm.doctorId}
                  onChange={(e) =>
                    setLeaveForm((f) => ({ ...f, doctorId: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="">Select Doctor *</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName}
                    </option>
                  ))}
                </select>
              )}

              <input
                type="date"
                required
                value={leaveForm.leaveDate}
                onChange={(e) =>
                  setLeaveForm((f) => ({ ...f, leaveDate: e.target.value }))
                }
                aria-label="Start date"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />

              <input
                type="date"
                value={leaveForm.endDate}
                onChange={(e) =>
                  setLeaveForm((f) => ({ ...f, endDate: e.target.value }))
                }
                aria-label="Optional end date"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />

              <input
                type="text"
                required
                value={leaveForm.reason}
                onChange={(e) =>
                  setLeaveForm((f) => ({ ...f, reason: e.target.value }))
                }
                placeholder="Reason (e.g., Medical Conference)"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold"
            >
              <CalendarOff className="w-3.5 h-3.5" />
              <span>Block Date</span>
            </button>
          </form>

          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {leaves.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">
                No doctor leaves or blocked dates configured.
              </p>
            ) : (
              leaves.map((lv) => {
                const docName = lv.isHospitalHoliday
                  ? 'All Doctors (Hospital OPD Holiday)'
                  : doctors.find((d) => d.id === lv.doctorId)?.fullName ||
                    'Doctor';
                return (
                  <div
                    key={lv.id}
                    className="p-4 flex items-center justify-between gap-4 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#123B63]">{docName}</p>
                      <p className="text-slate-600 tabular-nums mt-0.5">
                        {lv.leaveDate}
                        {lv.endDate ? ` to ${lv.endDate}` : ''} · {lv.reason}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          title: 'Remove Leave / Blocked Date',
                          description: `Remove blocked date ${lv.leaveDate} for ${docName}?`,
                          action: async () => {
                            await authFetch(`/api/admin/leaves/${lv.id}`, {
                              method: 'DELETE',
                            });
                            onNotify('Blocked date removed.');
                            await onRefresh();
                          },
                        })
                      }
                      className="p-2 rounded-lg text-[#D93030] hover:bg-red-50"
                      aria-label="Delete leave"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* DEPARTMENTS */}
      {section === 'departments' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#123B63]">
                Department Management
              </h2>
              <p className="text-xs text-slate-500">
                Only confirmed & active departments appear on the public website.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingDept(null);
                setDeptForm({
                  name: '',
                  description: '',
                  iconName: 'Stethoscope',
                  imageUrl: '',
                  isConfirmed: true,
                  isActive: true,
                  displayOrder: departments.length + 1,
                });
                setShowDeptForm(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Add Department</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {departments.map((dept) => (
              <div
                key={dept.id}
                className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-[11px] text-[#13A89E] font-medium">
                    {dept.isConfirmed ? 'Confirmed' : 'Unconfirmed'} ·{' '}
                    {dept.isActive ? 'Active' : 'Hidden'}
                  </p>
                  <h3 className="text-sm font-bold text-[#123B63] mt-0.5">
                    {dept.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                    {dept.description}
                  </p>
                </div>
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDept(dept);
                      setDeptForm({
                        name: dept.name,
                        description: dept.description,
                        iconName: dept.iconName,
                        imageUrl: dept.imageUrl || '',
                        isConfirmed: dept.isConfirmed,
                        isActive: dept.isActive,
                        displayOrder: dept.displayOrder,
                      });
                      setShowDeptForm(true);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#123B63]"
                  >
                    Edit
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          title: 'Delete Department',
                          description: `Remove department "${dept.name}"?`,
                          action: async () => {
                            await authFetch(`/api/admin/departments/${dept.id}`, {
                              method: 'DELETE',
                            });
                            onNotify('Department updated.');
                            await onRefresh();
                          },
                        })
                      }
                      className="px-3 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-[#D93030]"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SERVICES */}
      {section === 'services' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#123B63]">
                Services & Treatments Management
              </h2>
              <p className="text-xs text-slate-500">
                Configure procedures, approved pricing, estimated duration, and
                consultation approval requirements.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingService(null);
                setServiceForm({
                  name: '',
                  category: 'surgical',
                  description: '',
                  departmentId: '',
                  doctorId: '',
                  estimatedDurationMinutes: '',
                  priceInr: '',
                  requiresConsultation: true,
                  requiresDoctorApproval: false,
                  isBookable: true,
                  isActive: true,
                });
                setShowServiceForm(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Add Service</span>
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {services.map((srv) => (
              <div
                key={srv.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-medium text-[#13A89E] capitalize">
                    {srv.category} · {srv.isActive ? 'Active' : 'Inactive'}
                    {srv.priceInr !== null ? ` · INR ${srv.priceInr}` : ''}
                  </p>
                  <h3 className="text-sm font-bold text-[#123B63]">
                    {srv.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">
                    {srv.description}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingService(srv);
                      setServiceForm({
                        name: srv.name,
                        category: srv.category,
                        description: srv.description,
                        departmentId: srv.departmentId
                          ? String(srv.departmentId)
                          : '',
                        doctorId: srv.doctorId ? String(srv.doctorId) : '',
                        estimatedDurationMinutes: srv.estimatedDurationMinutes
                          ? String(srv.estimatedDurationMinutes)
                          : '',
                        priceInr:
                          srv.priceInr !== null ? String(srv.priceInr) : '',
                        requiresConsultation: srv.requiresConsultation,
                        requiresDoctorApproval: srv.requiresDoctorApproval,
                        isBookable: srv.isBookable,
                        isActive: srv.isActive,
                      });
                      setShowServiceForm(true);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#123B63]"
                  >
                    Edit
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          title: 'Delete Service',
                          description: `Permanently delete service "${srv.name}"?`,
                          action: async () => {
                            await authFetch(`/api/admin/services/${srv.id}`, {
                              method: 'DELETE',
                            });
                            onNotify('Service deleted.');
                            await onRefresh();
                          },
                        })
                      }
                      className="px-3 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-[#D93030]"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DOCTOR FORM MODAL */}
      {showDocForm && (
        <div
          className="fixed inset-0 z-50 bg-[#123B63]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={saveDoctor}
            className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <h3 className="text-lg font-bold text-[#123B63]">
              {editingDoctor ? 'Edit Doctor Profile' : 'Add Verified Doctor'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Full Name *
                </label>
                <input
                  required
                  value={docForm.fullName}
                  onChange={(e) =>
                    setDocForm((f) => ({ ...f, fullName: e.target.value }))
                  }
                  placeholder="Dr. Full Name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Qualifications *
                </label>
                <input
                  required
                  value={docForm.qualifications}
                  onChange={(e) =>
                    setDocForm((f) => ({
                      ...f,
                      qualifications: e.target.value,
                    }))
                  }
                  placeholder="e.g., MBBS, MD (General Medicine)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Department *
                </label>
                <select
                  value={docForm.departmentId}
                  onChange={(e) =>
                    setDocForm((f) => ({
                      ...f,
                      departmentId: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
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
                  Specialization *
                </label>
                <input
                  required
                  value={docForm.specialization}
                  onChange={(e) =>
                    setDocForm((f) => ({
                      ...f,
                      specialization: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Verified Experience (Years, optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={docForm.experienceYears}
                  onChange={(e) =>
                    setDocForm((f) => ({
                      ...f,
                      experienceYears: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Consultation Fee (INR, optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={docForm.consultationFee}
                  onChange={(e) =>
                    setDocForm((f) => ({
                      ...f,
                      consultationFee: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#123B63] mb-1">
                  Languages Spoken
                </label>
                <input
                  value={docForm.languagesSpoken}
                  onChange={(e) =>
                    setDocForm((f) => ({
                      ...f,
                      languagesSpoken: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#123B63] mb-1">
                  Biography
                </label>
                <textarea
                  rows={3}
                  value={docForm.biography}
                  onChange={(e) =>
                    setDocForm((f) => ({ ...f, biography: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2">
                <AdminImageUpload
                  label="Doctor Photograph"
                  currentUrl={docForm.photoUrl}
                  onUploaded={(url) =>
                    setDocForm((f) => ({ ...f, photoUrl: url }))
                  }
                />
              </div>
              <label className="flex items-center gap-2 font-semibold text-[#123B63]">
                <input
                  type="checkbox"
                  checked={docForm.isActive}
                  onChange={(e) =>
                    setDocForm((f) => ({ ...f, isActive: e.target.checked }))
                  }
                />
                <span>Active on Public Website</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDocForm(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold"
              >
                {busy ? 'Saving...' : 'Save Doctor'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SCHEDULE EDITOR MODAL */}
      {schedDoctor && (
        <div
          className="fixed inset-0 z-50 bg-[#123B63]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <h3 className="text-lg font-bold text-[#123B63]">
              Weekly Consultation Schedule — {schedDoctor.fullName}
            </h3>
            <div className="space-y-2">
              {schedRows.map((row, idx) => (
                <div
                  key={row.dayOfWeek}
                  className="grid grid-cols-2 sm:grid-cols-7 gap-2 items-center p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                >
                  <label className="flex items-center gap-2 font-semibold text-[#123B63]">
                    <input
                      type="checkbox"
                      checked={row.isActive}
                      onChange={(e) =>
                        setSchedRows((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, isActive: e.target.checked } : r
                          )
                        )
                      }
                    />
                    <span>{DAY_NAMES_FULL[row.dayOfWeek].slice(0, 3)}</span>
                  </label>
                  <input
                    type="time"
                    value={row.startTime}
                    disabled={!row.isActive}
                    onChange={(e) =>
                      setSchedRows((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, startTime: e.target.value } : r
                        )
                      )
                    }
                    className="px-2 py-1 rounded border border-slate-300 bg-white"
                  />
                  <input
                    type="time"
                    value={row.endTime}
                    disabled={!row.isActive}
                    onChange={(e) =>
                      setSchedRows((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, endTime: e.target.value } : r
                        )
                      )
                    }
                    className="px-2 py-1 rounded border border-slate-300 bg-white"
                  />
                  <input
                    type="time"
                    value={row.breakStart}
                    disabled={!row.isActive}
                    onChange={(e) =>
                      setSchedRows((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, breakStart: e.target.value } : r
                        )
                      )
                    }
                    title="Break start"
                    className="px-2 py-1 rounded border border-slate-300 bg-white"
                  />
                  <input
                    type="time"
                    value={row.breakEnd}
                    disabled={!row.isActive}
                    onChange={(e) =>
                      setSchedRows((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, breakEnd: e.target.value } : r
                        )
                      )
                    }
                    title="Break end"
                    className="px-2 py-1 rounded border border-slate-300 bg-white"
                  />
                  <select
                    value={row.slotDurationMinutes}
                    disabled={!row.isActive}
                    onChange={(e) =>
                      setSchedRows((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? {
                                ...r,
                                slotDurationMinutes: Number(e.target.value),
                              }
                            : r
                        )
                      )
                    }
                    className="px-2 py-1 rounded border border-slate-300 bg-white sm:col-span-2"
                  >
                    <option value={10}>10 min slots</option>
                    <option value={15}>15 min slots</option>
                    <option value={20}>20 min slots</option>
                    <option value={30}>30 min slots</option>
                  </select>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSchedDoctor(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={saveSchedule}
                className="px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold"
              >
                {busy ? 'Saving...' : 'Save Weekly Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DEPARTMENT MODAL */}
      {showDeptForm && (
        <div
          className="fixed inset-0 z-50 bg-[#123B63]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                if (editingDept) {
                  await authFetch(`/api/admin/departments/${editingDept.id}`, {
                    method: 'PUT',
                    body: JSON.stringify(deptForm),
                  });
                } else {
                  await authFetch('/api/admin/departments', {
                    method: 'POST',
                    body: JSON.stringify(deptForm),
                  });
                }
                setShowDeptForm(false);
                onNotify('Department saved.');
                await onRefresh();
              } catch (err: any) {
                onNotify(err?.message || 'Failed to save department.', true);
              } finally {
                setBusy(false);
              }
            }}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 text-xs"
          >
            <h3 className="text-lg font-bold text-[#123B63]">
              {editingDept ? 'Edit Department' : 'Add Department'}
            </h3>
            <div>
              <label className="block font-semibold text-[#123B63] mb-1">
                Department Name *
              </label>
              <input
                required
                value={deptForm.name}
                onChange={(e) =>
                  setDeptForm((f) => ({ ...f, name: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#123B63] mb-1">
                Description *
              </label>
              <textarea
                required
                rows={3}
                value={deptForm.description}
                onChange={(e) =>
                  setDeptForm((f) => ({ ...f, description: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <AdminImageUpload
              label="Department Photograph (Optional)"
              currentUrl={deptForm.imageUrl}
              onUploaded={(url) =>
                setDeptForm((f) => ({ ...f, imageUrl: url }))
              }
            />
            <div className="flex gap-4">
              <label className="flex items-center gap-2 font-semibold text-[#123B63]">
                <input
                  type="checkbox"
                  checked={deptForm.isConfirmed}
                  onChange={(e) =>
                    setDeptForm((f) => ({
                      ...f,
                      isConfirmed: e.target.checked,
                    }))
                  }
                />
                <span>Confirmed by Management</span>
              </label>
              <label className="flex items-center gap-2 font-semibold text-[#123B63]">
                <input
                  type="checkbox"
                  checked={deptForm.isActive}
                  onChange={(e) =>
                    setDeptForm((f) => ({ ...f, isActive: e.target.checked }))
                  }
                />
                <span>Active</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeptForm(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-[#123B63] text-white font-semibold"
              >
                Save Department
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SERVICE MODAL */}
      {showServiceForm && (
        <div
          className="fixed inset-0 z-50 bg-[#123B63]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                const payload = {
                  name: serviceForm.name,
                  category: serviceForm.category,
                  description: serviceForm.description,
                  departmentId: serviceForm.departmentId
                    ? Number(serviceForm.departmentId)
                    : null,
                  doctorId: serviceForm.doctorId
                    ? Number(serviceForm.doctorId)
                    : null,
                  estimatedDurationMinutes: serviceForm.estimatedDurationMinutes
                    ? Number(serviceForm.estimatedDurationMinutes)
                    : null,
                  priceInr: serviceForm.priceInr
                    ? Number(serviceForm.priceInr)
                    : null,
                  requiresConsultation: serviceForm.requiresConsultation,
                  requiresDoctorApproval: serviceForm.requiresDoctorApproval,
                  isBookable: serviceForm.isBookable,
                  isActive: serviceForm.isActive,
                };
                if (editingService) {
                  await authFetch(`/api/admin/services/${editingService.id}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload),
                  });
                } else {
                  await authFetch('/api/admin/services', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                  });
                }
                setShowServiceForm(false);
                onNotify('Service saved.');
                await onRefresh();
              } catch (err: any) {
                onNotify(err?.message || 'Failed to save service.', true);
              } finally {
                setBusy(false);
              }
            }}
            className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-3 text-xs"
          >
            <h3 className="text-lg font-bold text-[#123B63]">
              {editingService ? 'Edit Service' : 'Add Service'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Service Name *
                </label>
                <input
                  required
                  value={serviceForm.name}
                  onChange={(e) =>
                    setServiceForm((f) => ({ ...f, name: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Category *
                </label>
                <select
                  value={serviceForm.category}
                  onChange={(e) =>
                    setServiceForm((f) => ({
                      ...f,
                      category: e.target.value as any,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="surgical">Surgical Procedures</option>
                  <option value="medical">Medical Treatments</option>
                  <option value="diagnostic">Diagnostic Tests</option>
                  <option value="laboratory">Laboratory Services</option>
                  <option value="therapy">Therapy</option>
                  <option value="facility">Hospital Facilities</option>
                  <option value="insurance">Insurance Information</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Department (Optional)
                </label>
                <select
                  value={serviceForm.departmentId}
                  onChange={(e) =>
                    setServiceForm((f) => ({
                      ...f,
                      departmentId: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="">None</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Approved Price (INR, optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={serviceForm.priceInr}
                  onChange={(e) =>
                    setServiceForm((f) => ({ ...f, priceInr: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[#123B63] mb-1">
                Description *
              </label>
              <textarea
                required
                rows={3}
                value={serviceForm.description}
                onChange={(e) =>
                  setServiceForm((f) => ({ ...f, description: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-1.5 font-semibold text-[#123B63]">
                <input
                  type="checkbox"
                  checked={serviceForm.requiresConsultation}
                  onChange={(e) =>
                    setServiceForm((f) => ({
                      ...f,
                      requiresConsultation: e.target.checked,
                    }))
                  }
                />
                <span>Requires Consultation</span>
              </label>
              <label className="flex items-center gap-1.5 font-semibold text-[#123B63]">
                <input
                  type="checkbox"
                  checked={serviceForm.requiresDoctorApproval}
                  onChange={(e) =>
                    setServiceForm((f) => ({
                      ...f,
                      requiresDoctorApproval: e.target.checked,
                    }))
                  }
                />
                <span>Requires Doctor Approval</span>
              </label>
              <label className="flex items-center gap-1.5 font-semibold text-[#123B63]">
                <input
                  type="checkbox"
                  checked={serviceForm.isBookable}
                  onChange={(e) =>
                    setServiceForm((f) => ({
                      ...f,
                      isBookable: e.target.checked,
                    }))
                  }
                />
                <span>Bookable</span>
              </label>
              <label className="flex items-center gap-1.5 font-semibold text-[#123B63]">
                <input
                  type="checkbox"
                  checked={serviceForm.isActive}
                  onChange={(e) =>
                    setServiceForm((f) => ({
                      ...f,
                      isActive: e.target.checked,
                    }))
                  }
                />
                <span>Active</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowServiceForm(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-[#123B63] text-white font-semibold"
              >
                Save Service
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        loading={busy}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setBusy(true);
          try {
            await confirmState.action();
            setConfirmState(null);
          } catch (err: any) {
            onNotify(err?.message || 'Action failed.', true);
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
};
