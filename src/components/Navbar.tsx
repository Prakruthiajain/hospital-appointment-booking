import React, { useState } from 'react';
import { Menu, Phone, ShieldCheck, X } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { HospitalLogo } from './HospitalLogo';

interface NavbarProps {
  currentPath: string;
  navigate: (path: string) => void;
}

const PRIMARY_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Departments', path: '/departments' },
  { label: 'Doctors', path: '/doctors' },
  { label: 'Services', path: '/services' },
  { label: 'Facilities', path: '/facilities' },
  { label: 'Contact', path: '/contact' },
];

export const Navbar: React.FC<NavbarProps> = ({ currentPath, navigate }) => {
  const { data } = useHospital();
  const [mobileOpen, setMobileOpen] = useState(false);

  const settings = data?.settings || {};
  const hospitalName =
    settings.hospital_name || 'Sahyaadri Multispeciality Hospital';
  const phone = settings.phone || '+91 81722 65033';
  const phoneHref = `tel:${phone.replace(/\s+/g, '')}`;

  const handleNav = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#13A89E] rounded-lg"
          >
            <HospitalLogo
              logoUrl={settings.logo_url}
              hospitalName={hospitalName}
              size="md"
            />
            <span className="font-bold text-base sm:text-lg tracking-tight text-[#123B63] whitespace-nowrap">
              Sahyaadri Hospital
            </span>
          </button>

          {/* Zone 2: Primary Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-4 xl:gap-5 text-sm font-medium text-[#263445]"
          >
            {PRIMARY_LINKS.map((item) => {
              const active =
                item.path === '/'
                  ? currentPath === '/'
                  : currentPath.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-[#123B63] border-[#13A89E] font-semibold'
                      : 'text-[#263445]/80 border-transparent hover:text-[#123B63] hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Admin Link, Emergency Call & Primary Booking CTA */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('/admin')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                currentPath.startsWith('/admin')
                  ? 'bg-[#EAF5F7] border-[#13A89E] text-[#123B63]'
                  : 'bg-white border-slate-200 text-[#123B63] hover:border-[#13A89E]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#13A89E]" aria-hidden="true" />
              <span>Admin</span>
            </button>
            <a
              href={phoneHref}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-white bg-[#D93030] hover:bg-[#b82525] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D93030]"
            >
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Emergency</span>
            </a>
            <button
              type="button"
              onClick={() => handleNav('/book')}
              className="px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold text-white bg-[#123B63] hover:bg-[#0e2e4e] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123B63]"
            >
              Book Appointment
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden p-2 rounded-lg text-[#123B63] hover:bg-slate-100 min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2 shadow-lg">
            <div className="grid grid-cols-2 gap-1.5">
              {PRIMARY_LINKS.map((item) => {
                const active =
                  item.path === '/'
                    ? currentPath === '/'
                    : currentPath.startsWith(item.path);
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => handleNav(item.path)}
                    className={`px-3 py-2.5 rounded-lg text-left text-sm font-medium min-h-[44px] ${
                      active
                        ? 'bg-[#EAF5F7] text-[#123B63] font-semibold'
                        : 'text-[#263445] hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleNav('/insurance')}
                className="px-3 py-2.5 rounded-lg text-left text-sm font-medium text-[#263445] hover:bg-slate-50 min-h-[44px]"
              >
                Insurance
              </button>
              <button
                type="button"
                onClick={() => handleNav('/gallery')}
                className="px-3 py-2.5 rounded-lg text-left text-sm font-medium text-[#263445] hover:bg-slate-50 min-h-[44px]"
              >
                Gallery
              </button>
              <button
                type="button"
                onClick={() => handleNav('/track-appointment')}
                className="px-3 py-2.5 rounded-lg text-left text-sm font-medium text-[#263445] hover:bg-slate-50 min-h-[44px]"
              >
                Track Booking
              </button>
              <button
                type="button"
                onClick={() => handleNav('/admin')}
                className="px-3 py-2.5 rounded-lg text-left text-sm font-medium text-[#123B63] hover:bg-slate-50 min-h-[44px]"
              >
                Staff Portal
              </button>
            </div>

            <div className="pt-3 border-t border-slate-200 flex gap-2">
              <a
                href={phoneHref}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-semibold text-white bg-[#D93030] min-h-[44px]"
              >
                <Phone className="w-4 h-4" />
                <span>Call {phone}</span>
              </a>
              <button
                type="button"
                onClick={() => handleNav('/book')}
                className="flex-1 py-2.5 px-3 rounded-lg text-sm font-semibold text-white bg-[#123B63] min-h-[44px]"
              >
                Book Appointment
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Sticky Bottom Bar (Compact < 15% viewport height) */}
      {!currentPath.startsWith('/admin') && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-3 py-2 flex items-center gap-2 shadow-[0_-4px_16px_rgba(18,59,99,0.08)]">
          <a
            href={phoneHref}
            className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 rounded-lg bg-[#D93030] text-white text-xs font-semibold whitespace-nowrap"
          >
            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Emergency Call</span>
          </a>
          <button
            type="button"
            onClick={() => handleNav('/book')}
            className="flex-[1.3] h-10 rounded-lg bg-[#123B63] text-white text-xs font-semibold whitespace-nowrap"
          >
            Book Appointment
          </button>
        </div>
      )}
    </>
  );
};
