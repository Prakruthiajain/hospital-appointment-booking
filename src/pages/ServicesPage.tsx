import React, { useMemo, useState } from 'react';
import { CalendarCheck, Clock, Info, Search } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';

interface ServicesPageProps {
  onStartBooking: (preset?: {
    departmentId?: number;
    doctorId?: number;
    serviceId?: number;
  }) => void;
}

const CATEGORIES = [
  { id: 'all', label: 'All Categories' },
  { id: 'surgical', label: 'Surgical Procedures' },
  { id: 'medical', label: 'Medical Treatments' },
  { id: 'diagnostic', label: 'Diagnostic Tests' },
  { id: 'laboratory', label: 'Laboratory Services' },
  { id: 'therapy', label: 'Therapy' },
  { id: 'facility', label: 'Hospital Facilities' },
  { id: 'insurance', label: 'Insurance Information' },
];

export const ServicesPage: React.FC<ServicesPageProps> = ({
  onStartBooking,
}) => {
  const { data, loading } = useHospital();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const services = data?.services || [];
  const departments = data?.departments || [];
  const doctors = data?.doctors || [];

  const deptMap = useMemo(
    () => new Map(departments.map((d) => [d.id, d.name])),
    [departments]
  );
  const docMap = useMemo(
    () => new Map(doctors.map((d) => [d.id, d.fullName])),
    [doctors]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (category !== 'all' && s.category !== category) return false;
      if (q) {
        const deptName = s.departmentId ? deptMap.get(s.departmentId) || '' : '';
        const hay = `${s.name} ${s.description} ${s.category} ${deptName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [services, category, search, deptMap]);

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#13A89E]">
              Treatments & Procedures
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#123B63] mt-1">
              Services & Treatments
            </h1>
            <p className="text-sm text-slate-600 mt-2 max-w-2xl">
              Browse surgical procedures, medical consultations, diagnostics,
              and clinical support services. Surgical procedures require prior
              specialist evaluation and doctor approval.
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
              placeholder="Search service or treatment..."
              aria-label="Search hospital services"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                category === cat.id
                  ? 'bg-[#123B63] text-white'
                  : 'bg-white border border-slate-200 text-[#263445] hover:border-[#13A89E]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-44 rounded-xl bg-white animate-pulse border border-slate-200"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
            <p className="text-sm font-semibold text-[#123B63]">
              No services found in this view
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setSearch('');
              }}
              className="mt-3 text-xs font-semibold text-[#13A89E] underline"
            >
              Show All Services
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((srv) => {
              const deptName = srv.departmentId
                ? deptMap.get(srv.departmentId)
                : null;
              const docName = srv.doctorId ? docMap.get(srv.doctorId) : null;
              return (
                <div
                  key={srv.id}
                  className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="text-xs font-medium text-[#13A89E] capitalize flex flex-wrap items-center gap-2">
                      <span>{srv.category}</span>
                      {deptName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{deptName}</span>
                        </>
                      )}
                      {srv.requiresDoctorApproval && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#123B63]">
                            Consultation & Doctor Approval Required
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="text-lg font-bold text-[#123B63]">
                      {srv.name}
                    </h2>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {srv.description}
                    </p>

                    <div className="pt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                      {docName && (
                        <span>
                          <strong className="text-[#123B63]">Specialist:</strong>{' '}
                          {docName}
                        </span>
                      )}
                      {srv.estimatedDurationMinutes && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3.5 h-3.5 text-[#13A89E]" />
                          Est. {srv.estimatedDurationMinutes} mins
                        </span>
                      )}
                      <span className="tabular-nums">
                        <strong className="text-[#123B63]">Fee:</strong>{' '}
                        {srv.priceInr !== null
                          ? `INR ${srv.priceInr}`
                          : 'Confirmed upon clinical evaluation'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    {srv.requiresConsultation ? (
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <Info className="w-3.5 h-3.5 text-[#13A89E]" />
                        <span>Subject to specialist assessment</span>
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">
                        Available at hospital campus
                      </span>
                    )}

                    {srv.isBookable && (
                      <button
                        type="button"
                        onClick={() =>
                          onStartBooking({
                            departmentId: srv.departmentId ?? undefined,
                            doctorId: srv.doctorId ?? undefined,
                            serviceId: srv.id,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#123B63] hover:bg-[#0e2e4e] text-white text-xs font-semibold whitespace-nowrap"
                      >
                        <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Book Consultation</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
