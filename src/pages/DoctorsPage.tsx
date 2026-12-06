import React, { useMemo, useState } from 'react';
import { CalendarCheck, Clock, Languages, Search } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { DAY_NAMES_SHORT, formatTime12h } from '../lib/formatters';

interface DoctorsPageProps {
  onStartBooking: (preset?: {
    departmentId?: number;
    doctorId?: number;
  }) => void;
}

export const DoctorsPage: React.FC<DoctorsPageProps> = ({ onStartBooking }) => {
  const { data, loading } = useHospital();
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [specFilter, setSpecFilter] = useState<string>('all');
  const [dayFilter, setDayFilter] = useState<string>('all');

  const doctors = data?.doctors || [];
  const departments = data?.departments || [];

  const specializations = useMemo(() => {
    return Array.from(new Set(doctors.map((d) => d.specialization))).sort();
  }, [doctors]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (deptFilter !== 'all' && doc.departmentId !== Number(deptFilter)) {
        return false;
      }
      if (specFilter !== 'all' && doc.specialization !== specFilter) {
        return false;
      }
      if (dayFilter !== 'all') {
        const dayNum = Number(dayFilter);
        const hasDay = (doc.schedules || []).some(
          (s) => s.isActive && s.dayOfWeek === dayNum
        );
        if (!hasDay) return false;
      }
      if (q) {
        const hay =
          `${doc.fullName} ${doc.qualifications} ${doc.specialization} ${doc.departmentName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [doctors, deptFilter, specFilter, dayFilter, search]);

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <p className="text-xs font-semibold text-[#13A89E]">
            Clinical Team & OPD Timings
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#123B63] mt-1">
            Doctors Directory
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl">
            Filter specialists by department, specialization, or consultation
            day. Individual consultation timings are managed directly by
            hospital staff.
          </p>
        </div>

        {/* Filter Bar */}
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
              placeholder="Search name or qualification..."
              aria-label="Search doctors"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filter by department"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={specFilter}
            onChange={(e) => setSpecFilter(e.target.value)}
            aria-label="Filter by specialization"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
          >
            <option value="all">All Specializations</option>
            {specializations.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>

          <select
            value={dayFilter}
            onChange={(e) => setDayFilter(e.target.value)}
            aria-label="Filter by consultation day"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
          >
            <option value="all">Any Consultation Day</option>
            {DAY_NAMES_SHORT.map((day, idx) => (
              <option key={day} value={idx}>
                Available on {day}
              </option>
            ))}
          </select>
        </div>

        {/* Sample Schedule Transparency Notice if any sample records are active */}
        {doctors.some((d) => d.isSample) && (
          <div className="bg-white rounded-xl border border-amber-200 px-4 py-3 text-xs text-amber-900">
            <span className="font-semibold">Development Preview Note:</span>{' '}
            Profiles labelled &ldquo;Sample Schedule&rdquo; represent
            configurable OPD slot templates for testing appointment booking.
            Hospital management can add verified specialists and clear sample
            profiles in the Admin Portal.
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-72 rounded-xl bg-white animate-pulse border border-slate-200"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-[#123B63]">
              No matching doctors found
            </p>
            <p className="text-xs text-slate-600">
              Try clearing your filters or contact reception at +91 81722 65033
              for consultation timings.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDeptFilter('all');
                setSpecFilter('all');
                setDayFilter('all');
              }}
              className="mt-2 text-xs font-semibold text-[#13A89E] underline"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((doc) => {
              const activeSchedules = (doc.schedules || []).filter(
                (s) => s.isActive
              );
              return (
                <article
                  key={doc.id}
                  className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-start gap-4">
                      {doc.photoUrl ? (
                        <img
                          src={doc.photoUrl}
                          alt={doc.fullName}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-[#EAF5F7] border border-slate-200 flex items-center justify-center text-[#123B63] font-bold text-xl shrink-0">
                          {doc.fullName.charAt(0)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#13A89E]">
                          {doc.departmentName}
                          {doc.isSample ? ' · Sample Schedule' : ''}
                        </p>
                        <h2 className="text-lg font-bold text-[#123B63] mt-0.5 leading-snug">
                          {doc.fullName}
                        </h2>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {doc.qualifications}
                        </p>
                      </div>
                    </div>

                    {doc.biography && (
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {doc.biography}
                      </p>
                    )}

                    <div className="space-y-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
                      <div className="flex items-start gap-2">
                        <Clock
                          className="w-3.5 h-3.5 text-[#13A89E] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div>
                          <span className="font-semibold text-[#123B63]">
                            Consultation Timings:
                          </span>
                          {activeSchedules.length === 0 ? (
                            <p>Available on prior appointment</p>
                          ) : (
                            <div className="mt-1 space-y-0.5 tabular-nums">
                              {activeSchedules.slice(0, 3).map((s) => (
                                <p key={s.id}>
                                  {DAY_NAMES_SHORT[s.dayOfWeek]}:{' '}
                                  {formatTime12h(s.startTime)} –{' '}
                                  {formatTime12h(s.endTime)}
                                </p>
                              ))}
                              {activeSchedules.length > 3 && (
                                <p className="text-slate-500">
                                  + {activeSchedules.length - 3} more weekly
                                  sessions
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Languages
                          className="w-3.5 h-3.5 text-[#13A89E] shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          <span className="font-semibold text-[#123B63]">
                            Languages:
                          </span>{' '}
                          {doc.languagesSpoken}
                        </span>
                      </div>

                      {doc.experienceYears !== null && (
                        <p className="tabular-nums">
                          <span className="font-semibold text-[#123B63]">
                            Experience:
                          </span>{' '}
                          {doc.experienceYears} years
                        </p>
                      )}

                      {doc.consultationFee !== null && (
                        <p className="tabular-nums">
                          <span className="font-semibold text-[#123B63]">
                            Consultation Fee:
                          </span>{' '}
                          INR {doc.consultationFee}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onStartBooking({
                        departmentId: doc.departmentId,
                        doctorId: doc.id,
                      })
                    }
                    className="mt-5 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#123B63] hover:bg-[#0e2e4e] text-white text-xs font-semibold transition-colors"
                  >
                    <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Book Appointment</span>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
