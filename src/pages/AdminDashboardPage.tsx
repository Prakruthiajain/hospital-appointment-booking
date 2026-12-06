import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CalendarCheck,
  CalendarOff,
  FileText,
  Globe,
  Image,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Shield,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import type {
  AdminAppointment,
  AuditLogItem,
  Department,
  Doctor,
  DoctorLeave,
  DoctorSchedule,
  EnquiryItem,
  FacilityItem,
  GalleryImage,
  InsuranceProvider,
  ServiceItem,
  StaffUser,
  Testimonial,
} from '../types/hospital';
import { AdminAppointmentsTab } from './admin/AdminAppointmentsTab';
import { AdminClinicalTab } from './admin/AdminClinicalTab';
import { AdminContentTab } from './admin/AdminContentTab';
import {
  formatTime12h,
  getStatusLabel,
  getStatusStyle,
} from '../lib/formatters';

interface AdminDashboardPageProps {
  navigate: (path: string) => void;
}

type AdminTab =
  | 'overview'
  | 'appointments'
  | 'doctors'
  | 'leaves'
  | 'departments'
  | 'services'
  | 'facilities_insurance'
  | 'gallery_testimonials'
  | 'enquiries_patients'
  | 'website_staff';

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  navigate,
}) => {
  const {
    data,
    refreshBootstrap,
    firebaseUser,
    staffUser,
    authLoading,
    authError,
    signInWithGoogle,
    signOut,
    getIdToken,
    refreshStaffProfile,
  } = useHospital();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(
    null
  );

  // Admin datasets
  const [overview, setOverview] = useState<{
    todayIST: string;
    counts: Record<string, number>;
    departmentStats: Array<{
      departmentId: number;
      departmentName: string;
      count: number;
    }>;
    recentAuditLogs: AuditLogItem[];
  } | null>(null);
  const [appointments, setAppointments] = useState<AdminAppointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [schedules, setSchedules] = useState<DoctorSchedule[]>([]);
  const [leaves, setLeaves] = useState<DoctorLeave[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [facilities, setFacilities] = useState<FacilityItem[]>([]);
  const [insuranceProviders, setInsuranceProviders] = useState<
    InsuranceProvider[]
  >([]);
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);

  const isAuthorizedStaff =
    staffUser &&
    staffUser.isActive &&
    ['super_admin', 'admin', 'staff'].includes(staffUser.role);
  const isAdmin =
    staffUser &&
    staffUser.isActive &&
    ['super_admin', 'admin'].includes(staffUser.role);

  const notify = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 4500);
  }, []);

  const loadAllAdminData = useCallback(async () => {
    if (!isAuthorizedStaff) return;
    setLoadingData(true);
    try {
      const token = await getIdToken();
      const headers = { Authorization: `Bearer ${token}` };

      const requests = [
        fetch('/api/admin/overview', { headers }),
        fetch('/api/admin/appointments', { headers }),
        fetch('/api/admin/doctors', { headers }),
        fetch('/api/admin/services', { headers }),
        fetch('/api/admin/facilities', { headers }),
        fetch('/api/admin/insurance', { headers }),
        fetch('/api/admin/gallery', { headers }),
        fetch('/api/admin/testimonials', { headers }),
        fetch('/api/admin/enquiries', { headers }),
        fetch('/api/admin/patients', { headers }),
      ];

      if (isAdmin) {
        requests.push(fetch('/api/admin/users', { headers }));
      }

      const responses = await Promise.all(requests);
      const jsons = await Promise.all(
        responses.map((r) => (r.ok ? r.json().catch(() => null) : null))
      );

      if (jsons[0]) setOverview(jsons[0]);
      if (jsons[1]) setAppointments(jsons[1].appointments || []);
      if (jsons[2]) {
        setDoctors(jsons[2].doctors || []);
        setSchedules(jsons[2].schedules || []);
        setLeaves(jsons[2].leaves || []);
        setDepartments(jsons[2].departments || []);
      }
      if (jsons[3]) setServices(jsons[3].services || []);
      if (jsons[4]) setFacilities(jsons[4].facilities || []);
      if (jsons[5]) setInsuranceProviders(jsons[5].providers || []);
      if (jsons[6]) setGalleryImages(jsons[6].images || []);
      if (jsons[7]) setTestimonials(jsons[7].testimonials || []);
      if (jsons[8]) setEnquiries(jsons[8].enquiries || []);
      if (jsons[9]) setPatients(jsons[9].patients || []);
      if (isAdmin && jsons[10]) {
        setStaffUsers(jsons[10].users || []);
        setAuditLogs(jsons[10].auditLogs || []);
      }

      await refreshBootstrap();
    } catch {
      notify('Unable to load some admin records.', true);
    } finally {
      setLoadingData(false);
    }
  }, [isAuthorizedStaff, isAdmin, getIdToken, refreshBootstrap, notify]);

  useEffect(() => {
    if (isAuthorizedStaff) {
      loadAllAdminData();
    }
  }, [isAuthorizedStaff, loadAllAdminData]);

  // 1. Auth Loading
  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-sm font-medium text-[#123B63]">
          Verifying staff session...
        </p>
      </div>
    );
  }

  // 2. Unauthenticated Login Screen
  if (!firebaseUser) {
    return (
      <div className="py-16 px-4">
        <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-[#EAF5F7] text-[#123B63] flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#13A89E]">
              Sahyaadri Multispeciality Hospital
            </p>
            <h1 className="text-2xl font-bold text-[#123B63] mt-1">
              Staff & Admin Portal
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-2">
              Authorized hospital personnel only. Sign in with your verified
              Google Workspace or staff account to manage schedules and patient
              appointments.
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#D93030]">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full py-3 px-4 rounded-xl bg-[#123B63] hover:bg-[#0e2e4e] text-white text-sm font-semibold transition-colors"
          >
            Sign In with Google
          </button>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xs font-semibold text-slate-500 hover:text-[#123B63]"
          >
            Return to Public Hospital Website
          </button>
        </div>
      </div>
    );
  }

  // 3. Unauthorized / Pending Approval Gate
  if (!isAuthorizedStaff) {
    return (
      <div className="py-16 px-4">
        <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-5">
          <Shield className="w-10 h-10 text-amber-600 mx-auto" />
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-[#123B63]">
              Staff Authorization Required
            </h1>
            <p className="text-sm text-slate-600">
              Signed in as <strong>{firebaseUser.email}</strong>. Your account
              currently has status{' '}
              <strong>
                {staffUser?.isActive === false
                  ? 'Deactivated'
                  : staffUser?.role || 'Pending'}
              </strong>{' '}
              and does not have access to hospital administrative records.
            </p>
            <p className="text-xs text-slate-500">
              Please ask a Sahyaadri Hospital administrator to grant Staff or
              Admin access to your account.
            </p>
          </div>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={refreshStaffProfile}
              className="px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold"
            >
              Check Access Again
            </button>
            <button
              type="button"
              onClick={signOut}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const NAV_ITEMS: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'appointments', label: 'Appointments', icon: CalendarCheck },
    { id: 'doctors', label: 'Doctors & Schedules', icon: Stethoscope },
    { id: 'leaves', label: 'Leaves & Holidays', icon: CalendarOff },
    { id: 'departments', label: 'Departments', icon: Building2 },
    { id: 'services', label: 'Services', icon: FileText },
    { id: 'facilities_insurance', label: 'Facilities & Insurance', icon: Shield },
    { id: 'gallery_testimonials', label: 'Gallery & Testimonials', icon: Image },
    { id: 'enquiries_patients', label: 'Enquiries & Patients', icon: MessageSquare },
    { id: 'website_staff', label: 'Website & Staff', icon: Globe },
  ];

  return (
    <div className="min-h-[82vh] bg-[#EAF5F7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {toast && (
          <div
            role="status"
            className={`mb-4 px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium ${
              toast.isError
                ? 'bg-red-50 border-red-200 text-[#D93030]'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {toast.msg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar */}
          <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <div className="pb-3 border-b border-slate-200">
              <p className="text-xs font-semibold text-[#13A89E] uppercase">
                {staffUser.role.replace('_', ' ')}
              </p>
              <p className="text-sm font-bold text-[#123B63] truncate mt-0.5">
                {staffUser.fullName}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {staffUser.email}
              </p>
            </div>

            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-left transition-colors ${
                      active
                        ? 'bg-[#123B63] text-white'
                        : 'text-[#263445] hover:bg-[#EAF5F7]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D93030] hover:underline"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
              <button
                type="button"
                onClick={loadAllAdminData}
                className="text-xs font-semibold text-[#123B63] hover:underline"
              >
                {loadingData ? 'Syncing...' : 'Refresh'}
              </button>
            </div>
          </aside>

          {/* Main Admin Workspace */}
          <main className="lg:col-span-9 space-y-6">
            {tab === 'overview' && !overview && loadingData && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-20 rounded-xl bg-white border border-slate-200 animate-pulse"
                    />
                  ))}
                </div>
                <div className="h-64 rounded-xl bg-white border border-slate-200 animate-pulse" />
              </div>
            )}

            {tab === 'overview' && overview && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-bold text-[#123B63]">
                      Hospital Operations Overview
                    </h1>
                    <p className="text-xs text-slate-500 tabular-nums">
                      IST Date: {overview.todayIST}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('appointments')}
                    className="px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold hover:bg-[#0e2e4e]"
                  >
                    Manage All Bookings ({appointments.length})
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { label: 'Total', val: overview.counts.total },
                    { label: 'Pending', val: overview.counts.pending },
                    { label: 'Confirmed', val: overview.counts.confirmed },
                    { label: 'Today (IST)', val: overview.counts.today },
                    { label: 'Cancelled', val: overview.counts.cancelled },
                    { label: 'New Enquiries', val: overview.counts.newEnquiries },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="bg-white rounded-xl border border-slate-200 p-4"
                    >
                      <p className="text-xs text-slate-500">{kpi.label}</p>
                      <p className="text-2xl font-bold text-[#123B63] tabular-nums mt-1">
                        {kpi.val}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Recent Bookings Preview */}
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                    <h2 className="text-sm font-bold text-[#123B63]">
                      Recent Appointment Bookings
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('appointments')}
                      className="text-xs font-semibold text-[#13A89E] hover:underline"
                    >
                      View, Edit or Cancel All
                    </button>
                  </div>
                  {appointments.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      No appointment bookings recorded yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                            <th className="py-2.5 px-4">Ref</th>
                            <th className="py-2.5 px-4">Patient</th>
                            <th className="py-2.5 px-4">Doctor & Department</th>
                            <th className="py-2.5 px-4">Date & Time</th>
                            <th className="py-2.5 px-4">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {appointments.slice(0, 6).map((a) => (
                            <tr key={a.id} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-4 font-mono font-semibold text-[#123B63]">
                                {a.referenceNumber}
                              </td>
                              <td className="py-2.5 px-4">
                                <p className="font-semibold text-[#263445]">
                                  {a.patientName}
                                </p>
                                <p className="text-slate-500 tabular-nums">
                                  {a.patientMobile}
                                </p>
                              </td>
                              <td className="py-2.5 px-4">
                                <p className="font-semibold text-[#123B63]">
                                  {a.doctorName}
                                </p>
                                <p className="text-slate-500">{a.departmentName}</p>
                              </td>
                              <td className="py-2.5 px-4 tabular-nums">
                                {a.appointmentDate} · {formatTime12h(a.slotTime)}
                              </td>
                              <td className="py-2.5 px-4">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${getStatusStyle(
                                    a.status
                                  )}`}
                                >
                                  {getStatusLabel(a.status)}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <h2 className="text-sm font-bold text-[#123B63]">
                      Department-wise Appointments
                    </h2>
                    <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                      {overview.departmentStats.map((stat) => (
                        <div
                          key={stat.departmentId}
                          className="flex items-center justify-between py-1.5 border-b border-slate-100"
                        >
                          <span className="text-[#263445]">
                            {stat.departmentName}
                          </span>
                          <span className="font-mono font-bold text-[#123B63] tabular-nums">
                            {stat.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-[#123B63]">
                        Quick Actions
                      </h2>
                      <Users className="w-4 h-4 text-[#13A89E]" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setTab('appointments')}
                        className="p-3 rounded-lg bg-[#EAF5F7] text-left font-semibold text-[#123B63] hover:bg-[#d8edf1]"
                      >
                        Review Pending Bookings ({overview.counts.pending})
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('doctors')}
                        className="p-3 rounded-lg bg-[#EAF5F7] text-left font-semibold text-[#123B63] hover:bg-[#d8edf1]"
                      >
                        Manage Doctors & Timings
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('leaves')}
                        className="p-3 rounded-lg bg-[#EAF5F7] text-left font-semibold text-[#123B63] hover:bg-[#d8edf1]"
                      >
                        Block Dates / Doctor Leave
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('enquiries_patients')}
                        className="p-3 rounded-lg bg-[#EAF5F7] text-left font-semibold text-[#123B63] hover:bg-[#d8edf1]"
                      >
                        View Patient Enquiries ({overview.counts.newEnquiries})
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'appointments' && (
              <AdminAppointmentsTab
                appointments={appointments}
                doctors={doctors}
                departments={departments}
                onRefresh={loadAllAdminData}
                onNotify={notify}
              />
            )}

            {(tab === 'doctors' ||
              tab === 'leaves' ||
              tab === 'departments' ||
              tab === 'services') && (
              <AdminClinicalTab
                section={tab}
                doctors={doctors}
                schedules={schedules}
                leaves={leaves}
                departments={departments}
                services={services}
                isAdmin={Boolean(isAdmin)}
                onRefresh={loadAllAdminData}
                onNotify={notify}
              />
            )}

            {(tab === 'facilities_insurance' ||
              tab === 'gallery_testimonials' ||
              tab === 'enquiries_patients' ||
              tab === 'website_staff') && (
              <AdminContentTab
                section={tab}
                facilities={facilities}
                insuranceProviders={insuranceProviders}
                galleryImages={galleryImages}
                testimonials={testimonials}
                enquiries={enquiries}
                patients={patients}
                settings={data?.settings || {}}
                staffUsers={staffUsers}
                auditLogs={auditLogs}
                isAdmin={Boolean(isAdmin)}
                onRefresh={loadAllAdminData}
                onNotify={notify}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
