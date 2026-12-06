import React, { useMemo, useState } from 'react';
import { CalendarCheck, Search, X } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import type { Department } from '../types/hospital';
import { IconMapper } from '../components/IconMapper';

interface DepartmentsPageProps {
  onStartBooking: (preset?: {
    departmentId?: number;
    doctorId?: number;
    serviceId?: number;
  }) => void;
}

export const DepartmentsPage: React.FC<DepartmentsPageProps> = ({
  onStartBooking,
}) => {
  const { data, loading } = useHospital();
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);

  const departments = data?.departments || [];
  const doctors = data?.doctors || [];
  const services = data?.services || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return departments;
    return departments.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q)
    );
  }, [departments, search]);

  const deptDoctors = useMemo(() => {
    if (!selectedDept) return [];
    return doctors.filter((doc) => doc.departmentId === selectedDept.id);
  }, [doctors, selectedDept]);

  const deptServices = useMemo(() => {
    if (!selectedDept) return [];
    return services.filter((srv) => srv.departmentId === selectedDept.id);
  }, [services, selectedDept]);

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#13A89E]">
              Confirmed Clinical Specialities
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#123B63] mt-1">
              Medical Departments
            </h1>
            <p className="text-sm text-slate-600 mt-2 max-w-2xl">
              Explore our multispeciality departments, view available specialist
              schedules and linked services, and request an outpatient
              appointment.
            </p>
          </div>
          <div className="relative w-full md:w-80">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search department..."
              aria-label="Search medical departments"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-52 rounded-xl bg-white/80 animate-pulse border border-slate-200"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
            <p className="text-sm font-semibold text-[#123B63]">
              No departments matched "{search}"
            </p>
            <button
              type="button"
              onClick={() => setSearch('')}
              className="mt-3 text-xs font-semibold text-[#13A89E] underline"
            >
              Show all departments
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((dept) => {
              const linkedDocs = doctors.filter(
                (doc) => doc.departmentId === dept.id
              );
              const linkedServices = services.filter(
                (s) => s.departmentId === dept.id
              );
              return (
                <div
                  key={dept.id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between hover:border-[#13A89E] transition-colors"
                >
                  <div>
                    {dept.imageUrl && (
                      <img
                        src={dept.imageUrl}
                        alt={dept.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-36 w-full object-cover bg-slate-100"
                      />
                    )}
                    <div className="p-5">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-lg bg-[#EAF5F7] flex items-center justify-center text-[#123B63] shrink-0">
                          <IconMapper name={dept.iconName} className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-base font-bold text-[#123B63]">
                            {dept.name}
                          </h2>
                          <p className="text-xs text-slate-500">
                            {linkedDocs.length}{' '}
                            {linkedDocs.length === 1 ? 'Specialist' : 'Specialists'}
                            <span aria-hidden="true"> · </span>
                            {linkedServices.length}{' '}
                            {linkedServices.length === 1 ? 'Service' : 'Services'}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {dept.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 bg-[#EAF5F7]/50 border-t border-slate-200/80 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedDept(dept)}
                      className="text-xs font-semibold text-[#123B63] hover:text-[#13A89E]"
                    >
                      View Doctors & Services
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartBooking({ departmentId: dept.id })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#123B63] hover:bg-[#0e2e4e] text-white text-xs font-semibold whitespace-nowrap"
                    >
                      <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Book</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Department Details Modal */}
      {selectedDept && (
        <div
          className="fixed inset-0 z-50 bg-[#123B63]/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dept-modal-title"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#EAF5F7] flex items-center justify-center text-[#123B63]">
                  <IconMapper name={selectedDept.iconName} className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="dept-modal-title"
                    className="text-xl font-bold text-[#123B63]"
                  >
                    {selectedDept.name}
                  </h2>
                  <p className="text-xs text-[#13A89E] font-medium">
                    Sahyaadri Multispeciality Hospital
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDept(null)}
                aria-label="Close department details"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#263445] leading-relaxed">
              {selectedDept.description}
            </p>

            {/* Doctors in this department */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#123B63]">
                Available Specialists ({deptDoctors.length})
              </h3>
              {deptDoctors.length === 0 ? (
                <p className="text-xs text-slate-600 bg-[#EAF5F7]/60 rounded-lg p-3">
                  No specialist schedule published yet for this department. Call
                  +91 81722 65033 for direct reception assistance.
                </p>
              ) : (
                <div className="space-y-2">
                  {deptDoctors.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-white"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#123B63]">
                          {doc.fullName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {doc.qualifications}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDept(null);
                          onStartBooking({
                            departmentId: selectedDept.id,
                            doctorId: doc.id,
                          });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#123B63] text-white text-xs font-semibold whitespace-nowrap"
                      >
                        Book Slot
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Services in this department */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#123B63]">
                Department Services ({deptServices.length})
              </h3>
              {deptServices.length === 0 ? (
                <p className="text-xs text-slate-600">
                  Outpatient consultations and clinical evaluations are
                  available through reception.
                </p>
              ) : (
                <div className="space-y-2">
                  {deptServices.map((srv) => (
                    <div
                      key={srv.id}
                      className="p-3 rounded-xl bg-[#EAF5F7]/50 border border-slate-200"
                    >
                      <p className="text-sm font-semibold text-[#123B63]">
                        {srv.name}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {srv.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-200 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedDept(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = selectedDept.id;
                  setSelectedDept(null);
                  onStartBooking({ departmentId: id });
                }}
                className="px-4 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold"
              >
                Book in {selectedDept.name}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
