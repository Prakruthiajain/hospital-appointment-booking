import { useCallback, useEffect, useState } from 'react';
import { HospitalProvider } from './context/HospitalContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { DepartmentsPage } from './pages/DepartmentsPage';
import { DoctorsPage } from './pages/DoctorsPage';
import { ServicesPage } from './pages/ServicesPage';
import { FacilitiesPage } from './pages/FacilitiesPage';
import { InsurancePage } from './pages/InsurancePage';
import { GalleryPage } from './pages/GalleryPage';
import { BookingPage } from './pages/BookingPage';
import { TrackAppointmentPage } from './pages/TrackAppointmentPage';
import { ContactPage } from './pages/ContactPage';
import { PrivacyPolicyPage, TermsOfUsePage } from './pages/LegalPages';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const ROUTE_SEO: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Sahyaadri Multispeciality Hospital – Hassan, Karnataka',
    description:
      '24-hour multispeciality medical, surgical, and emergency care on Race Course Road, Hassan. Explore 18 clinical departments and book doctor appointments online.',
  },
  '/about': {
    title: 'About Hospital | Sahyaadri Multispeciality Hospital',
    description:
      'Learn about Sahyaadri Multispeciality Hospital in Hassan: healthcare philosophy, mission, vision, and clinical infrastructure.',
  },
  '/departments': {
    title: 'Medical Departments | Sahyaadri Multispeciality Hospital',
    description:
      'Explore 18 medical and surgical departments at Sahyaadri Multispeciality Hospital, Hassan including General Medicine, Surgery, Cardiology, and Neurology.',
  },
  '/doctors': {
    title: 'Doctors Directory | Sahyaadri Multispeciality Hospital',
    description:
      'Find specialist doctors, qualifications, languages spoken, and individual OPD consultation schedules at Sahyaadri Multispeciality Hospital.',
  },
  '/services': {
    title: 'Services & Treatments | Sahyaadri Multispeciality Hospital',
    description:
      'Search surgical procedures, medical treatments, diagnostic tests, laboratory services, and therapy options at Sahyaadri Hospital, Hassan.',
  },
  '/facilities': {
    title: 'Hospital Facilities | Sahyaadri Multispeciality Hospital',
    description:
      '24/7 Emergency care, ICU, modular operation theatres, diagnostic facilities, clinical laboratory, pharmacy, and ambulance services.',
  },
  '/insurance': {
    title: 'Insurance & TPA Desk | Sahyaadri Multispeciality Hospital',
    description:
      'Check empaneled health insurance providers, TPA assistance, and required cashless documentation at Sahyaadri Multispeciality Hospital.',
  },
  '/gallery': {
    title: 'Photo Gallery | Sahyaadri Multispeciality Hospital',
    description:
      'View approved campus, reception, facility, and clinical infrastructure photographs of Sahyaadri Multispeciality Hospital, Hassan.',
  },
  '/book': {
    title: 'Book Appointment | Sahyaadri Multispeciality Hospital',
    description:
      'Book an online doctor consultation slot across 18 departments with real-time slot availability at Sahyaadri Multispeciality Hospital, Hassan.',
  },
  '/track-appointment': {
    title: 'Track Appointment | Sahyaadri Multispeciality Hospital',
    description:
      'Check appointment confirmation status or request cancellation or rescheduling using your booking reference number.',
  },
  '/contact': {
    title: 'Contact & Directions | Sahyaadri Multispeciality Hospital',
    description:
      'Visit Sahyaadri Multispeciality Hospital at Race Course Road, Hassan 573201 or call +91 81722 65033.',
  },
  '/privacy-policy': {
    title: 'Privacy Policy | Sahyaadri Multispeciality Hospital',
    description:
      'Patient data confidentiality and privacy standards for Sahyaadri Multispeciality Hospital online appointment services.',
  },
  '/terms-of-use': {
    title: 'Terms of Use | Sahyaadri Multispeciality Hospital',
    description:
      'Terms of use and appointment booking guidelines for Sahyaadri Multispeciality Hospital, Hassan.',
  },
  '/admin': {
    title: 'Staff & Admin Portal | Sahyaadri Multispeciality Hospital',
    description:
      'Authorized staff portal for managing doctors, consultation schedules, appointments, departments, and hospital content.',
  },
};

function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '') || '/';
}

function AppShell() {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const [bookingPreset, setBookingPreset] = useState<
    | {
        departmentId?: number;
        doctorId?: number;
        serviceId?: number;
      }
    | undefined
  >(undefined);
  const [bookingResetKey, setBookingResetKey] = useState(0);

  const goToPath = useCallback((clean: string) => {
    if (window.location.pathname !== clean) {
      window.history.pushState({}, '', clean);
    }
    setCurrentPath(clean);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigate = useCallback(
    (to: string) => {
      const clean = normalizePath(to);
      if (clean === '/book') {
        setBookingPreset(undefined);
        setBookingResetKey((k) => k + 1);
      }
      goToPath(clean);
    },
    [goToPath]
  );

  const handleStartBooking = useCallback(
    (preset?: {
      departmentId?: number;
      doctorId?: number;
      serviceId?: number;
    }) => {
      setBookingPreset(preset);
      setBookingResetKey((k) => k + 1);
      goToPath('/book');
    },
    [goToPath]
  );

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const seo = ROUTE_SEO[currentPath] || ROUTE_SEO['/'];
    document.title = seo.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) {
      descEl.setAttribute('content', seo.description);
    }
  }, [currentPath]);

  const renderPage = () => {
    switch (currentPath) {
      case '/':
        return (
          <HomePage
            navigate={navigate}
            onStartBooking={handleStartBooking}
          />
        );
      case '/about':
        return <AboutPage navigate={navigate} />;
      case '/departments':
        return <DepartmentsPage onStartBooking={handleStartBooking} />;
      case '/doctors':
        return <DoctorsPage onStartBooking={handleStartBooking} />;
      case '/services':
        return <ServicesPage onStartBooking={handleStartBooking} />;
      case '/facilities':
        return <FacilitiesPage navigate={navigate} />;
      case '/insurance':
        return <InsurancePage navigate={navigate} />;
      case '/gallery':
        return <GalleryPage />;
      case '/book':
        return (
          <BookingPage
            preset={bookingPreset}
            resetKey={bookingResetKey}
            navigate={navigate}
          />
        );
      case '/track-appointment':
        return <TrackAppointmentPage />;
      case '/contact':
        return <ContactPage navigate={navigate} />;
      case '/privacy-policy':
        return <PrivacyPolicyPage />;
      case '/terms-of-use':
        return <TermsOfUsePage />;
      case '/admin':
        return <AdminDashboardPage navigate={navigate} />;
      default:
        return (
          <HomePage
            navigate={navigate}
            onStartBooking={handleStartBooking}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#EAF5F7] text-[#263445]">
      <Navbar currentPath={currentPath} navigate={navigate} />
      <div className="flex-1">{renderPage()}</div>
      <Footer navigate={navigate} />
      {!currentPath.startsWith('/admin') && <FloatingWhatsApp />}
    </div>
  );
}

export default function App() {
  return (
    <HospitalProvider>
      <AppShell />
    </HospitalProvider>
  );
}
