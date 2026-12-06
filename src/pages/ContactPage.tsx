import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { GOOGLE_MAPS_URL, buildWhatsAppUrl } from '../lib/formatters';

interface ContactPageProps {
  navigate: (path: string) => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({ navigate }) => {
  const { data } = useHospital();
  const settings = data?.settings || {};

  const address =
    settings.address ||
    'Race Course Road, Sandal Kote, Rangoli Halla, Hassan, Karnataka 573201, India';
  const phone = settings.phone || '+91 81722 65033';
  const phoneHref = `tel:${phone.replace(/\s+/g, '')}`;
  const whatsappNumber = settings.whatsapp_number || '918172265033';

  const [fullName, setFullName] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [email, setEmail] = useState('');
  const [enquiryType, setEnquiryType] = useState<
    'general' | 'appointment' | 'insurance' | 'feedback'
  >('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!consentGiven) {
      setError('Please provide consent to submit your enquiry.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phoneInput.trim(),
          email: email.trim(),
          enquiryType,
          subject: subject.trim(),
          message: message.trim(),
          consentGiven,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not send enquiry.');
      }
      setSuccessMsg(json.message);
      setFullName('');
      setPhoneInput('');
      setEmail('');
      setSubject('');
      setMessage('');
      setConsentGiven(false);
    } catch (err: any) {
      setError(err?.message || 'Unable to send enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <p className="text-xs font-semibold text-[#13A89E]">
            Reception & Directions
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#123B63] mt-1">
            Contact & Location
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl">
            Reach Sahyaadri Multispeciality Hospital reception 24 hours a day by
            telephone, WhatsApp, or our online enquiry form.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Hospital Info & Map */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <h2 className="text-lg font-bold text-[#123B63]">
                {settings.hospital_name || 'Sahyaadri Multispeciality Hospital'}
              </h2>

              <div className="space-y-4 text-sm text-[#263445]">
                <div className="flex items-start gap-3">
                  <MapPin
                    className="w-5 h-5 text-[#13A89E] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-[#123B63]">Address</p>
                    <p className="text-slate-600 mt-0.5">{address}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone
                    className="w-5 h-5 text-[#13A89E] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-[#123B63]">
                      Hospital Telephone (24/7)
                    </p>
                    <a
                      href={phoneHref}
                      className="text-[#123B63] font-bold hover:underline tabular-nums mt-0.5 inline-block"
                    >
                      {phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock
                    className="w-5 h-5 text-[#13A89E] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-[#123B63]">
                      Operating Hours
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      {settings.operating_hours ||
                        'Open 24 Hours (Emergency & Trauma Care 24/7; individual doctor OPD consultation timings apply)'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#123B63] text-white text-xs font-semibold"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Call Hospital</span>
                </a>
                <a
                  href={buildWhatsAppUrl(
                    whatsappNumber,
                    'Hello Sahyaadri Multispeciality Hospital, I would like to enquire about booking a doctor appointment.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#13A89E] text-white text-xs font-semibold"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>WhatsApp Reception</span>
                </a>
                <a
                  href={GOOGLE_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 text-[#123B63] text-xs font-semibold hover:bg-[#EAF5F7]"
                >
                  <span>Get Directions</span>
                </a>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden h-72">
              <iframe
                title="Sahyaadri Multispeciality Hospital Hassan Map"
                src="https://maps.google.com/maps?q=Sahyaadri+Multispeciality+Hospital+Race+Course+Road+Hassan+Karnataka+573201&output=embed"
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          {/* Contact Enquiry Form */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5"
            >
              <div>
                <h2 className="text-xl font-bold text-[#123B63]">
                  Send an Enquiry to Reception
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  For urgent medical emergencies, please call {phone} directly
                  rather than using this form.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-[#D93030]"
                >
                  {error}
                </div>
              )}

              {successMsg && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="enq-name"
                    className="block text-xs font-semibold text-[#123B63] mb-1"
                  >
                    Full Name *
                  </label>
                  <input
                    id="enq-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="enq-phone"
                    className="block text-xs font-semibold text-[#123B63] mb-1"
                  >
                    Phone Number *
                  </label>
                  <input
                    id="enq-phone"
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="enq-email"
                    className="block text-xs font-semibold text-[#123B63] mb-1"
                  >
                    Email (Optional)
                  </label>
                  <input
                    id="enq-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="enq-type"
                    className="block text-xs font-semibold text-[#123B63] mb-1"
                  >
                    Enquiry Category
                  </label>
                  <select
                    id="enq-type"
                    value={enquiryType}
                    onChange={(e) => setEnquiryType(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
                  >
                    <option value="general">General Enquiry</option>
                    <option value="appointment">Appointment Assistance</option>
                    <option value="insurance">Insurance / TPA Query</option>
                    <option value="feedback">Patient Feedback</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="enq-subject"
                  className="block text-xs font-semibold text-[#123B63] mb-1"
                >
                  Subject *
                </label>
                <input
                  id="enq-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="How can our reception assist you?"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
                />
              </div>

              <div>
                <label
                  htmlFor="enq-message"
                  className="block text-xs font-semibold text-[#123B63] mb-1"
                >
                  Message *
                </label>
                <textarea
                  id="enq-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Please avoid sharing sensitive personal medical reports in this enquiry form."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#13A89E]"
                />
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="mt-1 rounded border-slate-300 text-[#123B63]"
                />
                <span className="text-xs text-slate-600">
                  I consent to Sahyaadri Multispeciality Hospital contacting me
                  regarding this enquiry as described in the{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/privacy-policy')}
                    className="underline font-semibold text-[#123B63]"
                  >
                    Privacy Policy
                  </button>
                  .
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-lg bg-[#123B63] hover:bg-[#0e2e4e] text-white text-sm font-semibold disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Enquiry'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
