import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { buildWhatsAppUrl } from '../lib/formatters';

export const FloatingWhatsApp: React.FC = () => {
  const { data } = useHospital();
  const [open, setOpen] = useState(false);

  const whatsappNumber = data?.settings?.whatsapp_number || '918172265033';

  const options = [
    {
      label: 'Appointment Assistance',
      message:
        'Hello Sahyaadri Multispeciality Hospital, I would like to enquire about booking a doctor appointment.',
    },
    {
      label: 'General Hospital Enquiry',
      message:
        'Hello Sahyaadri Multispeciality Hospital, I have a general enquiry regarding hospital departments and timings.',
    },
    {
      label: 'Contact Hospital Reception',
      message:
        'Hello Sahyaadri Multispeciality Hospital reception, could you assist me with visiting information?',
    },
  ];

  return (
    <div className="fixed bottom-16 md:bottom-6 right-4 sm:right-6 z-40 flex flex-col items-end gap-2">
      {open && (
        <div className="w-72 bg-white rounded-xl border border-slate-200 shadow-xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-[#123B63]">
                WhatsApp Reception Desk
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Choose a topic below. Please do not share confidential medical
                reports over WhatsApp links.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp options"
              className="p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1.5">
            {options.map((opt) => (
              <a
                key={opt.label}
                href={buildWhatsAppUrl(whatsappNumber, opt.message)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium text-[#123B63] bg-[#EAF5F7] hover:bg-[#d8edf1] transition-colors"
              >
                {opt.label}
              </a>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="WhatsApp Enquiry"
        className="inline-flex items-center gap-2 h-12 px-4 rounded-full bg-[#13A89E] hover:bg-[#0f8f86] text-white text-sm font-semibold shadow-lg transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#13A89E]"
      >
        <MessageCircle className="w-5 h-5" aria-hidden="true" />
        <span className="hidden sm:inline">WhatsApp Enquiry</span>
      </button>
    </div>
  );
};
