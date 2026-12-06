export interface Department {
  id: number;
  name: string;
  slug: string;
  description: string;
  iconName: string;
  imageUrl: string | null;
  isConfirmed: boolean;
  isActive: boolean;
  displayOrder: number;
}

export interface DoctorSchedule {
  id: number;
  doctorId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  breakStart: string | null;
  breakEnd: string | null;
  slotDurationMinutes: number;
  isActive: boolean;
}

export interface Doctor {
  id: number;
  fullName: string;
  qualifications: string;
  specialization: string;
  departmentId: number;
  departmentName?: string;
  experienceYears: number | null;
  consultationFee: number | null;
  languagesSpoken: string;
  biography: string;
  photoUrl: string | null;
  isVerified: boolean;
  isSample: boolean;
  isActive: boolean;
  schedules?: DoctorSchedule[];
}

export interface ServiceItem {
  id: number;
  name: string;
  slug: string;
  category:
    | 'surgical'
    | 'medical'
    | 'diagnostic'
    | 'laboratory'
    | 'therapy'
    | 'facility'
    | 'insurance';
  description: string;
  departmentId: number | null;
  doctorId: number | null;
  estimatedDurationMinutes: number | null;
  priceInr: number | null;
  requiresConsultation: boolean;
  requiresDoctorApproval: boolean;
  isBookable: boolean;
  isActive: boolean;
}

export interface FacilityItem {
  id: number;
  name: string;
  slug: string;
  category: string;
  description: string;
  iconName: string;
  imageUrl: string | null;
  is24x7: boolean;
  isVerified: boolean;
  displayOrder: number;
}

export interface InsuranceProvider {
  id: number;
  companyName: string;
  tpaName: string | null;
  cashlessAvailable: boolean;
  coverageDetails: string;
  requiredDocuments: string;
  contactInfo: string | null;
  isActive: boolean;
}

export interface GalleryImage {
  id: number;
  title: string;
  category:
    | 'exterior'
    | 'reception'
    | 'consultation'
    | 'departments'
    | 'facilities'
    | 'infrastructure';
  imageUrl: string;
  caption: string | null;
  isApproved: boolean;
  displayOrder: number;
}

export interface Testimonial {
  id: number;
  patientName: string;
  departmentName: string;
  quote: string;
  visitDate: string | null;
  isVerified: boolean;
  isPublished: boolean;
}

export interface HospitalBootstrap {
  settings: Record<string, string>;
  departments: Department[];
  doctors: Doctor[];
  services: ServiceItem[];
  facilities: FacilityItem[];
  insuranceProviders: InsuranceProvider[];
  galleryImages: GalleryImage[];
  testimonials: Testimonial[];
}

export interface SlotOption {
  time: string;
  label: string;
  available: boolean;
  reason?: string;
}

export interface SlotAvailabilityResponse {
  date: string;
  doctorId: number;
  isAvailableDay: boolean;
  unavailableReason?: string;
  slotDurationMinutes: number;
  slots: SlotOption[];
}

export interface SlotSummaryDay {
  date: string;
  availableCount: number;
  totalSlots: number;
  isAvailableDay: boolean;
  unavailableReason?: string;
}

export interface SlotSummaryResponse {
  doctorId: number;
  startDate: string;
  days: SlotSummaryDay[];
  nextAvailableDate: string | null;
}

export interface AppointmentBookingResponse {
  referenceNumber: string;
  status: string;
  appointmentDate: string;
  slotTime: string;
  appointmentType: string;
  departmentName: string;
  doctorName: string;
  message: string;
}

export interface TrackedAppointment {
  referenceNumber: string;
  patientName: string;
  departmentName: string;
  doctorName: string;
  appointmentType: string;
  appointmentDate: string;
  slotTime: string;
  status: string;
  patientActionRequest: string | null;
  patientActionNote: string | null;
  history: Array<{
    toStatus: string;
    note: string | null;
    createdAt: string;
  }>;
}

export interface StaffUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'admin' | 'staff' | 'pending';
  isActive: boolean;
  createdAt?: string;
}

export interface AdminAppointment {
  id: number;
  referenceNumber: string;
  appointmentType: string;
  appointmentDate: string;
  slotTime: string;
  durationMinutes: number;
  status: string;
  reason: string | null;
  adminNotes: string | null;
  patientActionRequest: string | null;
  patientActionNote: string | null;
  createdAt: string;
  patientId: number;
  patientName: string;
  patientMobile: string;
  patientEmail: string | null;
  patientAgeOrDob: string;
  patientLanguage: string | null;
  doctorId: number;
  doctorName: string;
  departmentId: number;
  departmentName: string;
}

export interface DoctorLeave {
  id: number;
  doctorId: number | null;
  leaveDate: string;
  endDate: string | null;
  reason: string;
  isHospitalHoliday: boolean;
}

export interface EnquiryItem {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  subject: string;
  message: string;
  enquiryType: string;
  status: 'new' | 'in_progress' | 'resolved';
  staffNotes: string | null;
  createdAt: string;
}

export interface AuditLogItem {
  id: number;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string | null;
  createdAt: string;
}
