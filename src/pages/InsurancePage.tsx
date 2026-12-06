import React from 'react';
import { FileCheck2, Phone, ShieldAlert } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';

interface InsurancePageProps {
  navigate: (path: string) => void;
}

export const InsurancePage: React.FC<InsurancePageProps> = ({ navigate }) => {
  const { data } = useHospital();
  const providers = data?.insuranceProviders || [];
  const phone = data?.settings?.phone || '+91 81722 65033';

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <p className="text-xs font-semibold text-[#13A89E]">
            Billing & TPA Desk
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#123B63] mt-1">
            Health Insurance & TPA Information
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl">
            Cashless hospitalization and reimbursement eligibility depend on
            your specific policy terms, TPA approval, and current hospital
            empanelment status.
          </p>
        </div>

        {/* Important Accuracy Disclaimer */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-start gap-3">
          <ShieldAlert
            className="w-5 h-5 text-[#123B63] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="text-sm text-[#263445] space-y-1">
            <p className="font-semibold text-[#123B63]">
              Verify Your Policy Before Planned Admission
            </p>
            <p className="text-xs sm:text-sm text-slate-600">
              Only insurers and TPAs confirmed by Sahyaadri Multispeciality
              Hospital management are listed below. Acceptance of cashless
              claims is subject to insurer/TPA pre-authorization. Please call{' '}
              <a
                href={`tel:${phone.replace(/\s+/g, '')}`}
                className="font-semibold text-[#123B63] underline tabular-nums"
              >
                {phone}
              </a>{' '}
              to verify coverage for your policy.
            </p>
          </div>
        </div>

        {providers.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 space-y-5">
            <div className="flex items-start gap-3">
              <FileCheck2
                className="w-6 h-6 text-[#13A89E] shrink-0"
                aria-hidden="true"
              />
              <div className="space-y-2">
                <h2 className="text-lg font-bold text-[#123B63]">
                  Empaneled Insurance List Under Confirmation
                </h2>
                <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                  Hospital administration publishes confirmed insurance company
                  and TPA partnerships directly in this portal. In the meantime,
                  our billing and reception team can confirm cashless or
                  reimbursement documentation requirements for your health
                  insurance plan.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="rounded-xl bg-[#EAF5F7]/70 border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-[#123B63]">
                  Standard Documents Typically Requested by TPAs
                </h3>
                <ul className="mt-2 space-y-1 text-xs text-slate-600 list-disc pl-4">
                  <li>Valid Health Insurance Policy Copy / E-Card</li>
                  <li>Government Photo ID (Aadhaar / PAN / Passport)</li>
                  <li>Treating Doctor’s Admission / Consultation Note</li>
                  <li>Previous Diagnostic Reports & Investigations</li>
                </ul>
              </div>
              <div className="rounded-xl bg-[#EAF5F7]/70 border border-slate-200 p-4 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[#123B63]">
                    Contact Hospital Insurance Desk
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Speak directly with reception or submit an insurance enquiry
                    online.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 mt-4">
                  <a
                    href={`tel:${phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#123B63] text-white text-xs font-semibold tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{phone}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => navigate('/contact')}
                    className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-[#123B63] text-xs font-semibold"
                  >
                    Insurance Enquiry Form
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {providers.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-xl border border-slate-200 p-6 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#13A89E]">
                      {p.cashlessAvailable
                        ? 'Cashless Facility Available'
                        : 'Reimbursement Support'}
                      {p.tpaName ? ` · TPA: ${p.tpaName}` : ''}
                    </p>
                    <h2 className="text-lg font-bold text-[#123B63] mt-0.5">
                      {p.companyName}
                    </h2>
                  </div>
                </div>
                <div className="text-xs sm:text-sm text-slate-600 space-y-2 pt-2 border-t border-slate-100">
                  <p>
                    <strong className="text-[#123B63]">Coverage:</strong>{' '}
                    {p.coverageDetails}
                  </p>
                  <p>
                    <strong className="text-[#123B63]">
                      Required Documents:
                    </strong>{' '}
                    {p.requiredDocuments}
                  </p>
                  {p.contactInfo && (
                    <p>
                      <strong className="text-[#123B63]">Desk Contact:</strong>{' '}
                      {p.contactInfo}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
