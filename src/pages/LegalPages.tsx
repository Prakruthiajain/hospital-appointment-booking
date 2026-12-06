import React from 'react';

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#13A89E]">
              Healthcare Data Protection
            </p>
            <h1 className="text-3xl font-bold text-[#123B63] mt-1">
              Privacy Policy
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Sahyaadri Multispeciality Hospital, Race Course Road, Hassan,
              Karnataka 573201
            </p>
          </div>

          <section className="space-y-2 text-sm text-[#263445] leading-relaxed">
            <h2 className="text-base font-bold text-[#123B63]">
              1. Information We Collect
            </h2>
            <p>
              When you submit an online appointment request or enquiry, we
              collect only the minimum personal information necessary to
              coordinate care: your full name, mobile number, age or date of
              birth, optional email address, preferred language, and a brief
              consultation reason. We do not request or collect detailed medical
              records through public web forms.
            </p>
          </section>

          <section className="space-y-2 text-sm text-[#263445] leading-relaxed">
            <h2 className="text-base font-bold text-[#123B63]">
              2. Purpose & Consent
            </h2>
            <p>
              Patient information is collected strictly with your explicit
              consent for scheduling outpatient consultations, communicating
              appointment confirmations or schedule changes, and responding to
              hospital enquiries in alignment with applicable Indian data
              protection principles (Digital Personal Data Protection Act, 2023).
            </p>
          </section>

          <section className="space-y-2 text-sm text-[#263445] leading-relaxed">
            <h2 className="text-base font-bold text-[#123B63]">
              3. Confidentiality & Access Control
            </h2>
            <p>
              Patient appointment details are never published or exposed
              publicly. Access to appointment records inside the administrative
              portal is restricted to authenticated, authorized hospital staff
              with role-based permissions and administrative audit logging.
            </p>
          </section>

          <section className="space-y-2 text-sm text-[#263445] leading-relaxed">
            <h2 className="text-base font-bold text-[#123B63]">
              4. WhatsApp & Third-Party Links
            </h2>
            <p>
              Public WhatsApp enquiry buttons use prefilled general reception
              messages only. Please do not send confidential diagnostic reports,
              prescriptions, or sensitive health records over public chat links.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export const TermsOfUsePage: React.FC = () => {
  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#13A89E]">
              Platform Usage Guidelines
            </p>
            <h1 className="text-3xl font-bold text-[#123B63] mt-1">
              Terms of Use
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Sahyaadri Multispeciality Hospital, Hassan
            </p>
          </div>

          <section className="space-y-2 text-sm text-[#263445] leading-relaxed">
            <h2 className="text-base font-bold text-[#123B63]">
              1. Medical Emergency Disclaimer
            </h2>
            <p>
              Online appointment booking is intended solely for planned
              outpatient consultations. For medical emergencies, do not wait for
              an online appointment — call +91 81722 65033 or visit the
              Emergency Department immediately.
            </p>
          </section>

          <section className="space-y-2 text-sm text-[#263445] leading-relaxed">
            <h2 className="text-base font-bold text-[#123B63]">
              2. Appointment Confirmation
            </h2>
            <p>
              Submitting an online appointment request generates a booking
              reference number with an initial status of Pending. An appointment
              is confirmed only after hospital staff review and confirm the
              consultation slot. Consultation schedules may occasionally change
              due to clinical emergencies.
            </p>
          </section>

          <section className="space-y-2 text-sm text-[#263445] leading-relaxed">
            <h2 className="text-base font-bold text-[#123B63]">
              3. Clinical Procedures & Fees
            </h2>
            <p>
              Surgical procedures and specialized treatments (such as
              Gynecomastia Reduction) require an in-person specialist
              consultation and doctor approval prior to scheduling. Hospital
              charges and insurance/TPA eligibility are confirmed directly by
              hospital billing staff.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
