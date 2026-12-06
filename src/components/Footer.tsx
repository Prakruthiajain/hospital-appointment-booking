import React from 'react';
import { Clock, MapPin, Phone } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { GOOGLE_MAPS_URL } from '../lib/formatters';
import { HospitalLogo } from './HospitalLogo';

interface FooterProps {
  navigate: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ navigate }) => {
  const { data } = useHospital();
  const settings = data?.settings || {};
  const hospitalName =
    settings.hospital_name || 'Sahyaadri Multispeciality Hospital';
  const tagline =
    settings.tagline || 'Advanced Healthcare. Compassionate Care.';
  const address =
    settings.address ||
    'Race Course Road, Sandal Kote, Rangoli Halla, Hassan, Karnataka 573201, India';
  const phone = settings.phone || '+91 81722 65033';
  const phoneHref = `tel:${phone.replace(/\s+/g, '')}`;

  return (
    <footer className="bg-[#123B63] text-white/90 pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Hospital Identity */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <HospitalLogo
                logoUrl={settings.logo_url}
                hospitalName={hospitalName}
                size="md"
              />
              <div>
                <p className="font-semibold text-base text-white leading-tight">
                  {hospitalName}
                </p>
                <p className="text-xs text-[#7FE3DC] mt-0.5">{tagline}</p>
              </div>
            </div>
            <p className="text-sm text-white/75 leading-relaxed">
              Multispeciality clinical, surgical, diagnostic, and 24-hour
              emergency medical care serving Hassan and surrounding communities.
            </p>
          </div>

          {/* Patient Navigation */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">
              Hospital & Care
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="hover:text-white transition-colors"
                >
                  About Hospital
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/departments')}
                  className="hover:text-white transition-colors"
                >
                  Medical Departments
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/doctors')}
                  className="hover:text-white transition-colors"
                >
                  Doctors Directory
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/services')}
                  className="hover:text-white transition-colors"
                >
                  Services & Treatments
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/facilities')}
                  className="hover:text-white transition-colors"
                >
                  Hospital Facilities
                </button>
              </li>
            </ul>
          </div>

          {/* Patient Tools & Policies */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">
              Patient Services
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/book')}
                  className="hover:text-white transition-colors"
                >
                  Book Doctor Appointment
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/track-appointment')}
                  className="hover:text-white transition-colors"
                >
                  Track / Manage Booking
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/insurance')}
                  className="hover:text-white transition-colors"
                >
                  Insurance & TPA Desk
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/gallery')}
                  className="hover:text-white transition-colors"
                >
                  Photo Gallery
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="hover:text-white transition-colors"
                >
                  Staff & Admin Portal
                </button>
              </li>
            </ul>
          </div>

          {/* Contact & Hours */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white mb-4">
              Contact & Location
            </h3>
            <div className="flex items-start gap-2.5 text-sm text-white/80">
              <MapPin className="w-4 h-4 text-[#13A89E] shrink-0 mt-1" aria-hidden="true" />
              <span>{address}</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm">
              <Phone className="w-4 h-4 text-[#13A89E] shrink-0" aria-hidden="true" />
              <a
                href={phoneHref}
                className="font-medium text-white hover:underline tabular-nums"
              >
                {phone}
              </a>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-white/80">
              <Clock className="w-4 h-4 text-[#13A89E] shrink-0 mt-1" aria-hidden="true" />
              <span>
                Open 24 Hours (Emergency 24/7; doctor consultation timings vary
                by specialist)
              </span>
            </div>
            <div className="pt-2">
              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-xs font-semibold text-[#7FE3DC] hover:text-white underline underline-offset-4"
              >
                Get Directions on Google Maps
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/65">
          <p>
            &copy; {new Date().getFullYear()} {hospitalName}. All rights
            reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('/privacy-policy')}
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => navigate('/terms-of-use')}
              className="hover:text-white transition-colors"
            >
              Terms of Use
            </button>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="hover:text-white transition-colors"
            >
              Contact Reception
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
