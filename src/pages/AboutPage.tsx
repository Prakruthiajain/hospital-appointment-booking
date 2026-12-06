import React from 'react';
import { CheckCircle2, Clock, HeartHandshake, ShieldCheck } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';

interface AboutPageProps {
  navigate: (path: string) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ navigate }) => {
  const { data } = useHospital();
  const settings = data?.settings || {};
  const facilities = data?.facilities || [];
  const gallery = data?.galleryImages || [];

  const mainPhoto =
    gallery[0]?.imageUrl ||
    '/src/assets/images/hospital_reception_atrium_1796487472808.jpg';

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold text-[#13A89E]">
              About the Institution
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#123B63]">
              {settings.hospital_name || 'Sahyaadri Multispeciality Hospital'}
            </h1>
            <p className="text-base text-[#263445]/85 leading-relaxed">
              {settings.about_overview ||
                'Sahyaadri Multispeciality Hospital serves patients across Hassan and neighbouring districts with coordinated outpatient, inpatient, surgical, diagnostic, and 24-hour emergency care under one roof on Race Course Road.'}
            </p>
            <p className="text-sm font-medium text-[#123B63]">
              {settings.tagline || 'Advanced Healthcare. Compassionate Care.'}
            </p>
          </div>
          <div className="lg:col-span-5">
            <img
              src={mainPhoto}
              alt="Sahyaadri Multispeciality Hospital interior view"
              referrerPolicy="no-referrer"
              className="w-full h-64 sm:h-72 object-cover rounded-xl border border-slate-200 bg-[#EAF5F7]"
            />
          </div>
        </div>

        {/* Mission, Vision, Philosophy */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
            <HeartHandshake className="w-6 h-6 text-[#13A89E]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#123B63]">Our Mission</h2>
            <p className="text-sm text-[#263445]/85 leading-relaxed">
              {settings.mission ||
                'To deliver ethical, evidence-based multispeciality healthcare that is accessible, transparent, and attentive to every patient and family.'}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
            <ShieldCheck className="w-6 h-6 text-[#13A89E]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#123B63]">Our Vision</h2>
            <p className="text-sm text-[#263445]/85 leading-relaxed">
              {settings.vision ||
                'To be Hassan’s trusted clinical centre for safe medical and surgical care, supported by modern diagnostics and responsive round-the-clock emergency services.'}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
            <Clock className="w-6 h-6 text-[#13A89E]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#123B63]">
              Medical Care Approach
            </h2>
            <p className="text-sm text-[#263445]/85 leading-relaxed">
              {settings.care_approach ||
                'Every consultation begins with clear communication, thorough clinical evaluation, and coordinated specialist referrals when multidisciplinary care is needed.'}
            </p>
          </div>
        </div>

        {/* Healthcare Philosophy & Verified Infrastructure */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#13A89E]">
              Facilities & Infrastructure
            </p>
            <h2 className="text-2xl font-bold text-[#123B63] mt-1">
              Clinical Support & Hospital Services
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {facilities.map((fac) => (
              <div
                key={fac.id}
                className="rounded-xl bg-[#EAF5F7]/65 border border-slate-200 p-4 space-y-1.5"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#13A89E]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{fac.is24x7 ? '24/7 Facility' : fac.category}</span>
                </div>
                <h3 className="text-sm font-semibold text-[#123B63]">
                  {fac.name}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {fac.description}
                </p>
              </div>
            ))}
          </div>

          <div className="pt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/book')}
              className="px-5 py-2.5 rounded-lg bg-[#123B63] text-white text-sm font-semibold hover:bg-[#0e2e4e]"
            >
              Book a Consultation
            </button>
            <button
              type="button"
              onClick={() => navigate('/facilities')}
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-[#123B63] text-sm font-semibold hover:bg-[#EAF5F7]"
            >
              View All Facilities
            </button>
            <button
              type="button"
              onClick={() => navigate('/gallery')}
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-[#123B63] text-sm font-semibold hover:bg-[#EAF5F7]"
            >
              View Photo Gallery
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
