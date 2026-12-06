import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. Users (Staff & Administrators authenticated via Firebase Auth)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull().default('Hospital Staff'),
  role: text('role').notNull().default('pending'), // 'super_admin' | 'admin' | 'staff' | 'pending'
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Patients (Minimal PII collected with explicit consent)
export const patients = pgTable(
  'patients',
  {
    id: serial('id').primaryKey(),
    fullName: text('full_name').notNull(),
    mobile: text('mobile').notNull(),
    email: text('email'),
    ageOrDob: text('age_or_dob').notNull(),
    preferredLanguage: text('preferred_language'),
    consentGiven: boolean('consent_given').notNull().default(true),
    consentAt: timestamp('consent_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('patients_mobile_idx').on(table.mobile)]
);

// 3. Medical Departments
export const departments = pgTable(
  'departments',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description').notNull(),
    iconName: text('icon_name').notNull().default('Stethoscope'),
    imageUrl: text('image_url'),
    isConfirmed: boolean('is_confirmed').notNull().default(true),
    isActive: boolean('is_active').notNull().default(true),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('departments_active_idx').on(table.isActive, table.isConfirmed)]
);

// 4. Doctors
export const doctors = pgTable(
  'doctors',
  {
    id: serial('id').primaryKey(),
    fullName: text('full_name').notNull(),
    qualifications: text('qualifications').notNull(),
    specialization: text('specialization').notNull(),
    departmentId: integer('department_id')
      .references(() => departments.id, { onDelete: 'restrict' })
      .notNull(),
    experienceYears: integer('experience_years'),
    consultationFee: integer('consultation_fee'),
    languagesSpoken: text('languages_spoken').notNull().default('English, Kannada'),
    biography: text('biography').notNull().default(''),
    photoUrl: text('photo_url'),
    isVerified: boolean('is_verified').notNull().default(true),
    isSample: boolean('is_sample').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('doctors_dept_idx').on(table.departmentId, table.isActive)]
);

// 5. Services and Treatments
export const services = pgTable(
  'services',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    category: text('category').notNull(), // 'surgical' | 'medical' | 'diagnostic' | 'laboratory' | 'therapy' | 'facility' | 'insurance'
    description: text('description').notNull(),
    departmentId: integer('department_id').references(() => departments.id, {
      onDelete: 'set null',
    }),
    doctorId: integer('doctor_id').references(() => doctors.id, {
      onDelete: 'set null',
    }),
    estimatedDurationMinutes: integer('estimated_duration_minutes'),
    priceInr: integer('price_inr'),
    requiresConsultation: boolean('requires_consultation').notNull().default(false),
    requiresDoctorApproval: boolean('requires_doctor_approval').notNull().default(false),
    isBookable: boolean('is_bookable').notNull().default(true),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('services_cat_idx').on(table.category, table.isActive)]
);

// 6. Doctor Weekly Consultation Schedules
export const doctorSchedules = pgTable(
  'doctor_schedules',
  {
    id: serial('id').primaryKey(),
    doctorId: integer('doctor_id')
      .references(() => doctors.id, { onDelete: 'cascade' })
      .notNull(),
    dayOfWeek: integer('day_of_week').notNull(), // 0 = Sunday .. 6 = Saturday
    startTime: text('start_time').notNull(), // HH:mm 24h
    endTime: text('end_time').notNull(), // HH:mm 24h
    breakStart: text('break_start'), // HH:mm 24h optional
    breakEnd: text('break_end'), // HH:mm 24h optional
    slotDurationMinutes: integer('slot_duration_minutes').notNull().default(15),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('schedules_doctor_day_idx').on(table.doctorId, table.dayOfWeek)]
);

// 7. Doctor Leaves & Blocked Dates / Hospital Holidays
export const doctorLeaves = pgTable(
  'doctor_leaves',
  {
    id: serial('id').primaryKey(),
    doctorId: integer('doctor_id').references(() => doctors.id, {
      onDelete: 'cascade',
    }), // Null when hospital-wide holiday
    leaveDate: text('leave_date').notNull(), // YYYY-MM-DD
    endDate: text('end_date'), // YYYY-MM-DD optional range
    reason: text('reason').notNull().default('Scheduled Leave'),
    isHospitalHoliday: boolean('is_hospital_holiday').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('leaves_doctor_date_idx').on(table.doctorId, table.leaveDate)]
);

// 8. Appointments (with partial unique index preventing active slot double-booking)
export const appointments = pgTable(
  'appointments',
  {
    id: serial('id').primaryKey(),
    referenceNumber: text('reference_number').notNull().unique(),
    departmentId: integer('department_id')
      .references(() => departments.id, { onDelete: 'restrict' })
      .notNull(),
    doctorId: integer('doctor_id')
      .references(() => doctors.id, { onDelete: 'restrict' })
      .notNull(),
    patientId: integer('patient_id')
      .references(() => patients.id, { onDelete: 'restrict' })
      .notNull(),
    serviceId: integer('service_id').references(() => services.id, {
      onDelete: 'set null',
    }),
    appointmentType: text('appointment_type').notNull().default('new'), // 'new' | 'followup'
    appointmentDate: text('appointment_date').notNull(), // YYYY-MM-DD
    slotTime: text('slot_time').notNull(), // HH:mm
    durationMinutes: integer('duration_minutes').notNull().default(15),
    status: text('status').notNull().default('pending'), // 'pending' | 'confirmed' | 'rescheduled' | 'cancelled' | 'completed' | 'no_show'
    reason: text('reason'),
    adminNotes: text('admin_notes'),
    patientActionRequest: text('patient_action_request'), // null | 'cancel_requested' | 'reschedule_requested'
    patientActionNote: text('patient_action_note'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('appointments_active_slot_idx')
      .on(table.doctorId, table.appointmentDate, table.slotTime)
      .where(sql`${table.status} != 'cancelled'`),
    index('appointments_status_date_idx').on(table.status, table.appointmentDate),
    index('appointments_patient_idx').on(table.patientId),
  ]
);

// 9. Appointment Status History
export const appointmentStatusHistory = pgTable(
  'appointment_status_history',
  {
    id: serial('id').primaryKey(),
    appointmentId: integer('appointment_id')
      .references(() => appointments.id, { onDelete: 'cascade' })
      .notNull(),
    fromStatus: text('from_status'),
    toStatus: text('to_status').notNull(),
    changedByUserId: integer('changed_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    changedByRole: text('changed_by_role').notNull().default('system'),
    note: text('note'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('appt_history_idx').on(table.appointmentId)]
);

// 10. Hospital Facilities
export const hospitalFacilities = pgTable('hospital_facilities', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  iconName: text('icon_name').notNull().default('Building2'),
  imageUrl: text('image_url'),
  is24x7: boolean('is_24x7').notNull().default(false),
  isVerified: boolean('is_verified').notNull().default(true),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 11. Insurance Providers
export const insuranceProviders = pgTable('insurance_providers', {
  id: serial('id').primaryKey(),
  companyName: text('company_name').notNull(),
  tpaName: text('tpa_name'),
  cashlessAvailable: boolean('cashless_available').notNull().default(false),
  coverageDetails: text('coverage_details').notNull(),
  requiredDocuments: text('required_documents').notNull(),
  contactInfo: text('contact_info'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 12. Gallery Images
export const galleryImages = pgTable('gallery_images', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(), // 'exterior' | 'reception' | 'consultation' | 'departments' | 'facilities' | 'infrastructure'
  imageUrl: text('image_url').notNull(),
  caption: text('caption'),
  isApproved: boolean('is_approved').notNull().default(true),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 13. Contact Enquiries
export const contactEnquiries = pgTable(
  'contact_enquiries',
  {
    id: serial('id').primaryKey(),
    fullName: text('full_name').notNull(),
    phone: text('phone').notNull(),
    email: text('email'),
    subject: text('subject').notNull(),
    message: text('message').notNull(),
    enquiryType: text('enquiry_type').notNull().default('general'),
    status: text('status').notNull().default('new'), // 'new' | 'in_progress' | 'resolved'
    staffNotes: text('staff_notes'),
    consentGiven: boolean('consent_given').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('enquiries_status_idx').on(table.status)]
);

// 14. Website Settings (Key-Value configuration editable by Admins)
export const websiteSettings = pgTable('website_settings', {
  id: serial('id').primaryKey(),
  settingKey: text('setting_key').notNull().unique(),
  settingValue: text('setting_value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 15. Patient Testimonials (Only published when verified by Admin)
export const testimonials = pgTable('testimonials', {
  id: serial('id').primaryKey(),
  patientName: text('patient_name').notNull(),
  departmentName: text('department_name').notNull(),
  quote: text('quote').notNull(),
  visitDate: text('visit_date'),
  isVerified: boolean('is_verified').notNull().default(false),
  isPublished: boolean('is_published').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 16. Audit Logs for Administrative & Sensitive Actions
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    actorUserId: integer('actor_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    actorEmail: text('actor_email').notNull(),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    details: text('details'),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('audit_created_idx').on(table.createdAt)]
);

// Relations
export const departmentsRelations = relations(departments, ({ many }) => ({
  doctors: many(doctors),
  services: many(services),
  appointments: many(appointments),
}));

export const doctorsRelations = relations(doctors, ({ one, many }) => ({
  department: one(departments, {
    fields: [doctors.departmentId],
    references: [departments.id],
  }),
  schedules: many(doctorSchedules),
  leaves: many(doctorLeaves),
  services: many(services),
  appointments: many(appointments),
}));

export const doctorSchedulesRelations = relations(doctorSchedules, ({ one }) => ({
  doctor: one(doctors, {
    fields: [doctorSchedules.doctorId],
    references: [doctors.id],
  }),
}));

export const doctorLeavesRelations = relations(doctorLeaves, ({ one }) => ({
  doctor: one(doctors, {
    fields: [doctorLeaves.doctorId],
    references: [doctors.id],
  }),
}));

export const servicesRelations = relations(services, ({ one }) => ({
  department: one(departments, {
    fields: [services.departmentId],
    references: [departments.id],
  }),
  doctor: one(doctors, {
    fields: [services.doctorId],
    references: [doctors.id],
  }),
}));

export const patientsRelations = relations(patients, ({ many }) => ({
  appointments: many(appointments),
}));

export const appointmentsRelations = relations(appointments, ({ one, many }) => ({
  department: one(departments, {
    fields: [appointments.departmentId],
    references: [departments.id],
  }),
  doctor: one(doctors, {
    fields: [appointments.doctorId],
    references: [doctors.id],
  }),
  patient: one(patients, {
    fields: [appointments.patientId],
    references: [patients.id],
  }),
  service: one(services, {
    fields: [appointments.serviceId],
    references: [services.id],
  }),
  history: many(appointmentStatusHistory),
}));

export const appointmentStatusHistoryRelations = relations(
  appointmentStatusHistory,
  ({ one }) => ({
    appointment: one(appointments, {
      fields: [appointmentStatusHistory.appointmentId],
      references: [appointments.id],
    }),
    changedBy: one(users, {
      fields: [appointmentStatusHistory.changedByUserId],
      references: [users.id],
    }),
  })
);
