import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import {
  GOOGLE_MAPS_URL,
  buildWhatsAppUrl,
  summarizeDoctorDays,
} from '../lib/formatters';
import { IconMapper } from '../components/IconMapper';

interface HomePageProps {
  navigate: (path: string) => void;
  onStartBooking: (preset?: {
    departmentId?: number;
    doctorId?: number;
    serviceId?: number;
  }) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  navigate,
  onStartBooking,
}) => {
  const { data, loading } = useHospital();
  const settings = data?.settings || {};
  const departments = data?.departments || [];
  const doctors = data?.doctors || [];
  const services = data?.services || [];
  const facilities = data?.facilities || [];
  const testimonials = data?.testimonials || [];
  const gallery = data?.galleryImages || [];

  const phone = settings.phone || '+91 81722 65033';
  const phoneHref = `tel:${phone.replace(/\s+/g, '')}`;
  const whatsappNumber = settings.whatsapp_number || '918172265033';
  const address =
    settings.address ||
    'Race Course Road, Sandal Kote, Rangoli Halla, Hassan, Karnataka 573201, India';

  const heroImage =
    gallery.find((g) => g.category === 'exterior')?.imageUrl ||
    gallery.find((g) => g.category === 'reception')?.imageUrl ||
    '/src/assets/images/hospital_reception_atrium_1796487472808.jpg';

  const featuredDepts = departments.slice(0, 8);
  const featuredDoctors = doctors.slice(0, 3);
  const featuredServices = services.slice(0, 4);
  const featuredFacilities = facilities.slice(0, 4);

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="text-xs font-medium text-[#13A89E] tracking-wide flex flex-wrap items-center gap-2">
                <span>Sahyaadri Multispeciality Hospital</span>
                <span aria-hidden="true">·</span>
                <span>Hassan, Karnataka</span>
                <span aria-hidden="true">·</span>
                <span>Open 24 Hours</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-bold tracking-tight text-[#123B63] leading-[1.1]">
                {settings.hero_headline || 'Your Health. Our Priority.'}
              </h1>

              <p className="text-base sm:text-lg text-[#263445]/85 leading-relaxed max-w-xl">
                {settings.hero_subheadline ||
                  '24-hour multispeciality medical, surgical, and emergency care on Race Course Road, Hassan. Explore departments, review specialist consultation timings, and request appointments online.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onStartBooking()}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#123B63] hover:bg-[#0e2e4e] text-white text-sm sm:text-base font-semibold transition-colors whitespace-nowrap"
                >
                  <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Book an Appointment</span>
                </button>
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-[#EAF5F7] text-[#123B63] text-sm sm:text-base font-semibold transition-colors whitespace-nowrap"
                >
                  <Phone className="w-4 h-4 text-[#D93030]" aria-hidden="true" />
                  <span className="tabular-nums">Call {phone}</span>
                </a>
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-600">
                <button
                  type="button"
                  onClick={() => navigate('/track-appointment')}
                  className="font-medium text-[#123B63] hover:text-[#13A89E] underline underline-offset-4"
                >
                  Track or Modify Existing Booking
                </button>
                <a
                  href={buildWhatsAppUrl(
                    whatsappNumber,
                    'Hello Sahyaadri Multispeciality Hospital, I would like to enquire about booking a doctor appointment.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#13A89E] hover:text-[#0d827a] underline underline-offset-4"
                >
                  Enquire via WhatsApp
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-2xl overflow-hidden bg-[#EAF5F7] border border-slate-200">
                <img
                  src={heroImage}
                  alt="Sahyaadri Multispeciality Hospital reception and outpatient facility"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#123B63]/90 via-[#123B63]/45 to-transparent p-5 text-white">
                  <p className="text-sm font-semibold">
                    {settings.tagline ||
                      'Advanced Healthcare. Compassionate Care.'}
                  </p>
                  <p className="text-xs text-white/80 mt-0.5">
                    Race Course Road, Hassan · 24/7 Emergency & Multispeciality
                    Care
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column Quick Action & Fact Strip below hero split */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-[#EAF5F7] border border-slate-200/80 p-4">
              <p className="text-xs font-semibold text-[#13A89E]">
                Operating Hours
              </p>
              <p className="text-sm font-semibold text-[#123B63] mt-1">
                Open 24 Hours
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Emergency care 24/7 · Doctor OPD timings vary individually
              </p>
            </div>
            <div className="rounded-xl bg-[#EAF5F7] border border-slate-200/80 p-4">
              <p className="text-xs font-semibold text-[#13A89E]">
                Clinical Departments
              </p>
              <p className="text-sm font-semibold text-[#123B63] mt-1 tabular-nums">
                {departments.length || 18} Specialities
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Medical, surgical, renal, cardiac, neuro & trauma care
              </p>
            </div>
            <div className="rounded-xl bg-[#EAF5F7] border border-slate-200/80 p-4">
              <p className="text-xs font-semibold text-[#13A89E]">
                Helpline & Reception
              </p>
              <a
                href={phoneHref}
                className="block text-sm font-semibold text-[#123B63] hover:underline mt-1 tabular-nums"
              >
                {phone}
              </a>
              <p className="text-xs text-slate-600 mt-0.5">
                Tap to call hospital reception directly
              </p>
            </div>
            <div className="rounded-xl bg-[#EAF5F7] border border-slate-200/80 p-4">
              <p className="text-xs font-semibold text-[#13A89E]">Location</p>
              <p className="text-sm font-semibold text-[#123B63] mt-1">
                Race Course Road, Hassan
              </p>
              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-xs text-[#123B63] underline mt-0.5"
              >
                Open Google Maps Directions
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Emergency Notice Banner */}
      <section className="bg-[#D93030] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>
              {settings.emergency_notice ||
                'For medical emergencies, do not wait for an online appointment. Contact the hospital or visit the emergency department immediately.'}
            </span>
          </div>
          <a
            href={phoneHref}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-white text-[#D93030] text-xs font-bold whitespace-nowrap shrink-0 hover:bg-red-50 transition-colors tabular-nums"
          >
            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{phone}</span>
          </a>
        </div>
      </section>

      {/* Hospital Introduction */}
      <section className="py-14 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold text-[#13A89E]">
                About Sahyaadri Multispeciality Hospital
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#123B63]">
                Coordinated Multispeciality Care in Hassan
              </h2>
              <p className="text-sm sm:text-base text-[#263445]/85 leading-relaxed">
                {settings.about_overview ||
                  'Sahyaadri Multispeciality Hospital serves patients across Hassan and neighbouring districts with coordinated outpatient, inpatient, surgical, diagnostic, and 24-hour emergency care under one roof on Race Course Road.'}
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123B63] hover:text-[#13A89E]"
                >
                  <span>Read Hospital Philosophy & Mission</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#EAF5F7] border border-slate-200/70">
                <Clock className="w-5 h-5 text-[#13A89E] mb-2" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#123B63]">
                  24-Hour Hospital Access
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Round-the-clock emergency reception, trauma triage, and
                  inpatient monitoring.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#EAF5F7] border border-slate-200/70">
                <ShieldCheck className="w-5 h-5 text-[#13A89E] mb-2" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#123B63]">
                  Staff-Confirmed Slots
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Online booking requests match real doctor schedules and are
                  confirmed by hospital staff.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Medical Departments */}
      <section className="py-12 lg:py-16 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold text-[#13A89E]">
                Clinical Specialities
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#123B63] mt-1">
                Medical & Surgical Departments
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/departments')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123B63] hover:text-[#13A89E] whitespace-nowrap"
            >
              <span>View All {departments.length} Departments</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-44 rounded-xl bg-slate-100 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {featuredDepts.map((dept) => (
                <div
                  key={dept.id}
                  className="rounded-xl bg-[#EAF5F7]/55 border border-slate-200 p-5 flex flex-col justify-between hover:border-[#13A89E] transition-colors"
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#123B63] mb-4">
                      <IconMapper name={dept.iconName} className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-semibold text-[#123B63]">
                      {dept.name}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-3 leading-relaxed">
                      {dept.description}
                    </p>
                  </div>
                  <div className="pt-4 mt-4 border-t border-slate-200/80 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onStartBooking({ departmentId: dept.id })}
                      className="text-xs font-semibold text-[#123B63] hover:text-[#13A89E]"
                    >
                      Book Consultation
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/departments')}
                      className="text-xs text-slate-500 hover:text-[#123B63]"
                    >
                      Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Doctors / OPD Consultation Schedules */}
      <section className="py-14 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold text-[#13A89E]">
                Specialist Directory
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#123B63] mt-1">
                Doctors & Consultation Schedules
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/doctors')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123B63] hover:text-[#13A89E] whitespace-nowrap"
            >
              <span>Explore Doctors Directory</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {featuredDoctors.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
              <Stethoscope className="w-8 h-8 text-[#13A89E] mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#123B63]">
                Doctor profiles are managed by hospital staff
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Please call reception at {phone} for specialist consultation
                availability today.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredDoctors.map((doc) => (
                <div
                  key={doc.id}
                  className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start gap-4">
                      {doc.photoUrl ? (
                        <img
                          src={doc.photoUrl}
                          alt={doc.fullName}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-[#EAF5F7] border border-slate-200 flex items-center justify-center text-[#123B63] font-bold text-lg shrink-0">
                          {doc.fullName.charAt(0)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs text-[#13A89E] font-medium">
                          {doc.departmentName}
                          {doc.isSample ? ' · Sample Schedule' : ''}
                        </p>
                        <h3 className="text-base font-bold text-[#123B63] mt-0.5">
                          {doc.fullName}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {doc.qualifications}
                        </p>
                      </div>
                    </div>

                    <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                      <p>
                        <span className="font-semibold text-[#123B63]">
                          OPD Days:
                        </span>{' '}
                        {summarizeDoctorDays(doc.schedules)}
                      </p>
                      <p>
                        <span className="font-semibold text-[#123B63]">
                          Languages:
                        </span>{' '}
                        {doc.languagesSpoken}
                      </p>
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
                    className="mt-5 w-full py-2.5 px-4 rounded-lg bg-[#123B63] hover:bg-[#0e2e4e] text-white text-xs font-semibold transition-colors"
                  >
                    Book Appointment
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Services & Facilities Split */}
      <section className="py-14 lg:py-16 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Services */}
          <div>
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold text-[#13A89E]">
                  Treatments & Diagnostics
                </p>
                <h2 className="text-2xl font-bold text-[#123B63] mt-1">
                  Clinical Services
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/services')}
                className="text-xs font-semibold text-[#123B63] hover:text-[#13A89E]"
              >
                All Services
              </button>
            </div>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-[#EAF5F7]/35">
              {featuredServices.map((srv) => (
                <div key={srv.id} className="p-4 sm:p-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#13A89E] capitalize">
                      {srv.category}
                      {srv.requiresDoctorApproval
                        ? ' · Requires consultation & doctor approval'
                        : ''}
                    </p>
                    <h3 className="text-sm sm:text-base font-semibold text-[#123B63] mt-0.5">
                      {srv.name}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                      {srv.description}
                    </p>
                  </div>
                  {srv.isBookable && (
                    <button
                      type="button"
                      onClick={() =>
                        onStartBooking({
                          departmentId: srv.departmentId ?? undefined,
                          serviceId: srv.id,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-[#123B63] text-xs font-semibold text-[#123B63] whitespace-nowrap shrink-0"
                    >
                      Consult
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Facilities */}
          <div>
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold text-[#13A89E]">
                  Infrastructure
                </p>
                <h2 className="text-2xl font-bold text-[#123B63] mt-1">
                  Hospital Facilities
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/facilities')}
                className="text-xs font-semibold text-[#123B63] hover:text-[#13A89E]"
              >
                All Facilities
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {featuredFacilities.map((fac) => (
                <div
                  key={fac.id}
                  className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col"
                >
                  {fac.imageUrl && (
                    <img
                      src={fac.imageUrl}
                      alt={fac.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-32 w-full object-cover bg-slate-100"
                    />
                  )}
                  <div className="p-4 flex-1">
                    <p className="text-xs font-medium text-[#13A89E]">
                      {fac.category}
                      {fac.is24x7 ? ' · 24/7' : ''}
                    </p>
                    <h3 className="text-sm font-semibold text-[#123B63] mt-0.5">
                      {fac.name}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                      {fac.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Sahyaadri */}
      <section className="py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-semibold text-[#13A89E]">
              Patient-First Standards
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#123B63] mt-1">
              Why Patients Choose Sahyaadri
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                title: '01. Round-the-Clock Readiness',
                body: '24-hour emergency, trauma triage, ICU monitoring, and ambulance coordination.',
              },
              {
                title: '02. Multispeciality Depth',
                body: '18 medical and surgical departments collaborating under one roof in Hassan.',
              },
              {
                title: '03. Transparent Scheduling',
                body: 'Individual specialist timings, genuine slot availability, and clear staff confirmation.',
              },
              {
                title: '04. Accessible Location',
                body: 'Located on Race Course Road, Sandal Kote, Rangoli Halla for straightforward regional access.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-white rounded-xl border border-slate-200 p-5"
              >
                <h3 className="text-base font-semibold text-[#123B63]">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Verified Testimonials (rendered ONLY when hospital management has verified & published testimonials) */}
      {testimonials.length > 0 && (
        <section className="py-14 bg-white border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <p className="text-xs font-semibold text-[#13A89E]">
                Verified Feedback
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#123B63] mt-1">
                Patient Experiences
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.slice(0, 3).map((t) => (
                <blockquote
                  key={t.id}
                  className="rounded-xl bg-[#EAF5F7]/60 border border-slate-200 p-6 flex flex-col justify-between"
                >
                  <p className="text-sm text-[#263445] leading-relaxed">
                    "{t.quote}"
                  </p>
                  <footer className="mt-4 pt-3 border-t border-slate-200/80 text-xs text-slate-600">
                    <span className="font-semibold text-[#123B63]">
                      {t.patientName}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{t.departmentName}</span>
                    {t.visitDate && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{t.visitDate}</span>
                      </>
                    )}
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Location & Contact Card */}
      <section className="py-14 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-[#EAF5F7] border border-slate-200 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-semibold text-[#13A89E]">
                Visit or Contact Reception
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#123B63]">
                {settings.hospital_name || 'Sahyaadri Multispeciality Hospital'}
              </h2>
              <div className="flex items-start gap-2.5 text-sm text-[#263445]">
                <MapPin className="w-4 h-4 text-[#13A89E] shrink-0 mt-1" aria-hidden="true" />
                <span>{address}</span>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#123B63] text-white text-sm font-semibold hover:bg-[#0e2e4e] tabular-nums"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>{phone}</span>
                </a>
                <a
                  href={GOOGLE_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white border border-slate-300 text-[#123B63] text-sm font-semibold hover:bg-slate-50"
                >
                  <span>Get Directions</span>
                </a>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="text-sm font-semibold text-[#123B63] hover:text-[#13A89E] underline underline-offset-4"
                >
                  Send Enquiry Form
                </button>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-white h-60">
                <iframe
                  title="Sahyaadri Multispeciality Hospital Location Map"
                  src="https://maps.google.com/maps?q=Sahyaadri+Multispeciality+Hospital+Race+Course+Road+Hassan+Karnataka+573201&output=embed"
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
