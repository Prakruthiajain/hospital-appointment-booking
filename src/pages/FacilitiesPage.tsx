import React from 'react';
import { Phone } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { IconMapper } from '../components/IconMapper';

interface FacilitiesPageProps {
  navigate: (path: string) => void;
}

export const FacilitiesPage: React.FC<FacilitiesPageProps> = ({ navigate }) => {
  const { data, loading } = useHospital();
  const facilities = data?.facilities || [];
  const phone = data?.settings?.phone || '+91 81722 65033';

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#13A89E]">
              Verified Clinical Infrastructure
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#123B63] mt-1">
              Hospital Facilities
            </h1>
            <p className="text-sm text-slate-600 mt-2 max-w-2xl">
              Verified inpatient, critical care, surgical, diagnostic, and
              support facilities available at Sahyaadri Multispeciality Hospital.
            </p>
          </div>
          <a
            href={`tel:${phone.replace(/\s+/g, '')}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D93030] text-white text-xs font-semibold whitespace-nowrap self-start"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span>24/7 Emergency Helpline: {phone}</span>
          </a>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-56 rounded-xl bg-white animate-pulse border border-slate-200"
              />
            ))}
          </div>
        ) : facilities.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
            <p className="text-sm font-semibold text-[#123B63]">
              Facility details are updated by hospital management.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {facilities.map((fac) => (
              <div
                key={fac.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col"
              >
                {fac.imageUrl ? (
                  <img
                    src={fac.imageUrl}
                    alt={fac.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-44 w-full object-cover bg-slate-100"
                  />
                ) : (
                  <div className="h-28 bg-[#EAF5F7] flex items-center px-6 border-b border-slate-200/80">
                    <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#123B63]">
                      <IconMapper name={fac.iconName} className="w-6 h-6" />
                    </div>
                  </div>
                )}

                <div className="p-6 flex-1 space-y-2">
                  <p className="text-xs font-medium text-[#13A89E]">
                    {fac.category}
                    {fac.is24x7 ? ' · Open 24/7' : ''}
                  </p>
                  <h2 className="text-lg font-bold text-[#123B63]">
                    {fac.name}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {fac.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#123B63]">
              Need Ambulance or Inpatient Admission Assistance?
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Contact our 24-hour reception desk for immediate guidance or room
              availability enquiries.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="px-4 py-2.5 rounded-lg bg-[#123B63] text-white text-xs font-semibold"
            >
              Contact Reception
            </button>
            <button
              type="button"
              onClick={() => navigate('/insurance')}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-[#123B63] text-xs font-semibold"
            >
              Insurance Information
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
