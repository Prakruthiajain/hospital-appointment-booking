import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { and, asc, desc, eq, ilike, ne, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  appointmentStatusHistory,
  appointments,
  auditLogs,
  contactEnquiries,
  departments,
  doctorLeaves,
  doctorSchedules,
  doctors,
  galleryImages,
  hospitalFacilities,
  insuranceProviders,
  patients,
  services,
  testimonials,
  users,
  websiteSettings,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import { getDoctorAvailableSlots, getTodayIST } from './src/lib/slots.ts';
import {
  checkSupabaseStatus,
  isSupabaseConfigured,
  syncAppointmentStatusToSupabase,
  syncAppointmentToSupabase,
} from './src/lib/supabase.ts';
import {
  type AuthRequest,
  requireAdmin,
  requireAuth,
  requireStaff,
} from './src/middleware/auth.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');

// Sliding-window in-memory rate limiter
const rateBuckets = new Map<string, number[]>();
function createRateLimiter(windowMs: number, maxRequests: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const recent = (rateBuckets.get(key) || []).filter(
      (ts) => now - ts < windowMs
    );
    if (recent.length >= maxRequests) {
      return res.status(429).json({
        error:
          'Too many requests. Please wait a moment before trying again.',
      });
    }
    recent.push(now);
    rateBuckets.set(key, recent);
    next();
  };
}

// Helpers
function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function isValidSafeUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  if (url.startsWith('/uploads/') || url.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

async function writeAuditLog(params: {
  actorUserId?: number | null;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string | number;
  details?: string;
  ipAddress?: string;
}) {
  try {
    await db.insert(auditLogs).values({
      actorUserId: params.actorUserId ?? null,
      actorEmail: params.actorEmail,
      action: params.action,
      entityType: params.entityType,
      entityId: String(params.entityId),
      details: params.details ?? null,
      ipAddress: params.ipAddress ?? null,
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

// Validation schemas
const createAppointmentSchema = z.object({
  departmentId: z.number().int().positive(),
  doctorId: z.number().int().positive(),
  serviceId: z.number().int().positive().nullable().optional(),
  appointmentType: z.enum(['new', 'followup']),
  appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slotTime: z.string().regex(/^\d{2}:\d{2}$/),
  fullName: z.string().trim().min(2).max(120),
  mobile: z
    .string()
    .trim()
    .refine((v) => normalizePhone(v).length === 10, {
      message: 'Enter a valid 10-digit Indian mobile number.',
    }),
  email: z
    .string()
    .trim()
    .email()
    .max(150)
    .optional()
    .or(z.literal('')),
  ageOrDob: z.string().trim().min(1).max(30),
  preferredLanguage: z.string().trim().max(40).optional().or(z.literal('')),
  reason: z.string().trim().max(400).optional().or(z.literal('')),
  consentGiven: z.literal(true, {
    message:
      'Patient consent is required before submitting an appointment request.',
  }),
});

const patientActionSchema = z.object({
  referenceNumber: z.string().trim().min(5).max(40),
  mobile: z.string().trim().min(10).max(20),
  action: z.enum(['cancel_requested', 'reschedule_requested']),
  note: z.string().trim().max(300).optional().or(z.literal('')),
});

const enquirySchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(20),
  email: z.string().trim().email().max(150).optional().or(z.literal('')),
  subject: z.string().trim().min(2).max(150),
  message: z.string().trim().min(5).max(1200),
  enquiryType: z
    .enum(['general', 'appointment', 'insurance', 'feedback'])
    .default('general'),
  consentGiven: z.literal(true),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', true);

  // Security headers (preserve iframe embed compatibility for AI Studio)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()'
    );
    next();
  });

  app.use(express.json({ limit: '4mb' }));

  // Serve safe uploaded images
  app.get('/uploads/:filename', (req, res) => {
    const filename = path.basename(req.params.filename || '');
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      return res.status(400).send('Invalid file name');
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      return res.status(403).send('Access denied');
    }
    if (!fs.existsSync(resolved)) {
      return res.status(404).send('Not found');
    }
    res.sendFile(resolved);
  });

  // Health Check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'Sahyaadri Multispeciality Hospital' });
  });

  // SEO: robots.txt & sitemap.xml
  app.get('/robots.txt', (req, res) => {
    const baseUrl =
      process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl =
      process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const pages = [
      '',
      '/about',
      '/departments',
      '/doctors',
      '/services',
      '/facilities',
      '/insurance',
      '/gallery',
      '/book',
      '/track-appointment',
      '/contact',
      '/privacy-policy',
      '/terms-of-use',
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
      .map(
        (p) =>
          `  <url><loc>${baseUrl}${p}</loc><changefreq>weekly</changefreq></url>`
      )
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  // ==================== PUBLIC API ====================

  let supabaseBackfillStarted = false;
  async function backfillAppointmentsToSupabase(): Promise<number> {
    if (!isSupabaseConfigured()) return 0;
    const rows = await db
      .select({
        referenceNumber: appointments.referenceNumber,
        appointmentType: appointments.appointmentType,
        appointmentDate: appointments.appointmentDate,
        slotTime: appointments.slotTime,
        durationMinutes: appointments.durationMinutes,
        status: appointments.status,
        reason: appointments.reason,
        serviceId: appointments.serviceId,
        departmentName: departments.name,
        doctorName: doctors.fullName,
        patientName: patients.fullName,
        patientMobile: patients.mobile,
        patientEmail: patients.email,
        patientAgeOrDob: patients.ageOrDob,
        preferredLanguage: patients.preferredLanguage,
        consentGiven: patients.consentGiven,
      })
      .from(appointments)
      .innerJoin(departments, eq(appointments.departmentId, departments.id))
      .innerJoin(doctors, eq(appointments.doctorId, doctors.id))
      .innerJoin(patients, eq(appointments.patientId, patients.id))
      .orderBy(desc(appointments.createdAt))
      .limit(200);

    const allServices = await db
      .select({ id: services.id, name: services.name })
      .from(services);
    const serviceMap = new Map(allServices.map((s) => [s.id, s.name]));

    let syncedCount = 0;
    for (const r of rows) {
      const res = await syncAppointmentToSupabase({
        reference_number: r.referenceNumber,
        department_name: r.departmentName,
        doctor_name: r.doctorName,
        service_name: r.serviceId ? serviceMap.get(r.serviceId) ?? null : null,
        appointment_type: r.appointmentType === 'followup' ? 'followup' : 'new',
        appointment_date: r.appointmentDate,
        slot_time: r.slotTime,
        duration_minutes: r.durationMinutes,
        status: r.status,
        patient_name: r.patientName,
        patient_mobile: r.patientMobile,
        patient_email: r.patientEmail,
        patient_age_or_dob: r.patientAgeOrDob,
        preferred_language: r.preferredLanguage,
        reason: r.reason,
        consent_given: Boolean(r.consentGiven),
      });
      if (res.synced) syncedCount++;
    }
    return syncedCount;
  }

  app.get('/api/public/bootstrap', async (_req, res) => {
    try {
      await ensureSeeded();
      if (!supabaseBackfillStarted && isSupabaseConfigured()) {
        supabaseBackfillStarted = true;
        backfillAppointmentsToSupabase().catch((err) => {
          console.error('Supabase initial backfill failed:', err);
          supabaseBackfillStarted = false;
        });
      }

      const [
        settingsRows,
        deptRows,
        doctorRows,
        scheduleRows,
        serviceRows,
        facilityRows,
        insuranceRows,
        galleryRows,
        testimonialRows,
      ] = await Promise.all([
        db.select().from(websiteSettings),
        db
          .select()
          .from(departments)
          .where(
            and(eq(departments.isActive, true), eq(departments.isConfirmed, true))
          )
          .orderBy(asc(departments.displayOrder), asc(departments.name)),
        db
          .select()
          .from(doctors)
          .where(eq(doctors.isActive, true))
          .orderBy(asc(doctors.isSample), asc(doctors.fullName)),
        db
          .select()
          .from(doctorSchedules)
          .where(eq(doctorSchedules.isActive, true))
          .orderBy(asc(doctorSchedules.dayOfWeek), asc(doctorSchedules.startTime)),
        db
          .select()
          .from(services)
          .where(eq(services.isActive, true))
          .orderBy(asc(services.category), asc(services.name)),
        db
          .select()
          .from(hospitalFacilities)
          .where(eq(hospitalFacilities.isVerified, true))
          .orderBy(asc(hospitalFacilities.displayOrder)),
        db
          .select()
          .from(insuranceProviders)
          .where(eq(insuranceProviders.isActive, true))
          .orderBy(asc(insuranceProviders.companyName)),
        db
          .select()
          .from(galleryImages)
          .where(eq(galleryImages.isApproved, true))
          .orderBy(asc(galleryImages.displayOrder), desc(galleryImages.createdAt)),
        db
          .select()
          .from(testimonials)
          .where(
            and(
              eq(testimonials.isVerified, true),
              eq(testimonials.isPublished, true)
            )
          )
          .orderBy(desc(testimonials.createdAt)),
      ]);

      const settings: Record<string, string> = {};
      for (const row of settingsRows) {
        if (
          row.settingKey === 'samples_cleared' ||
          row.settingKey === 'sample_doctors_all_depts_v1' ||
          row.settingKey === 'verified_sahyaadri_doctors_v1'
        ) {
          continue;
        }
        settings[row.settingKey] = row.settingValue;
      }

      const deptMap = new Map(deptRows.map((d) => [d.id, d.name]));
      const schedByDoc = new Map<number, typeof scheduleRows>();
      for (const sc of scheduleRows) {
        const list = schedByDoc.get(sc.doctorId) || [];
        list.push(sc);
        schedByDoc.set(sc.doctorId, list);
      }

      const enrichedDoctors = doctorRows.map((doc) => ({
        ...doc,
        departmentName: deptMap.get(doc.departmentId) || 'Multispeciality',
        schedules: schedByDoc.get(doc.id) || [],
      }));

      res.json({
        settings,
        departments: deptRows,
        doctors: enrichedDoctors,
        services: serviceRows,
        facilities: facilityRows,
        insuranceProviders: insuranceRows,
        galleryImages: galleryRows,
        testimonials: testimonialRows,
      });
    } catch (error) {
      console.error('Bootstrap fetch failed:', error);
      res.status(500).json({ error: 'Unable to load hospital information.' });
    }
  });

  app.get('/api/public/slots', async (req, res) => {
    try {
      await ensureSeeded();
      const doctorId = Number(req.query.doctorId);
      const date = String(req.query.date || '');

      if (!Number.isInteger(doctorId) || doctorId <= 0) {
        return res.status(400).json({ error: 'Valid doctorId is required.' });
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ error: 'Date must be YYYY-MM-DD.' });
      }

      const [doc] = await db
        .select()
        .from(doctors)
        .where(and(eq(doctors.id, doctorId), eq(doctors.isActive, true)))
        .limit(1);

      if (!doc) {
        return res.status(404).json({ error: 'Doctor profile not found.' });
      }

      const availability = await getDoctorAvailableSlots(doctorId, date);
      res.json(availability);
    } catch (error) {
      console.error('Slot calculation failed:', error);
      res.status(500).json({ error: 'Unable to check consultation slots.' });
    }
  });

  app.get('/api/public/slots-summary', async (req, res) => {
    try {
      await ensureSeeded();
      const doctorId = Number(req.query.doctorId);
      const { dateStr: todayIST } = getTodayIST();
      const rawStart = String(req.query.startDate || todayIST);
      const rawDays = Number(req.query.days || 14);
      const daysCount = Math.min(21, Math.max(1, Number.isFinite(rawDays) ? Math.floor(rawDays) : 14));

      if (!Number.isInteger(doctorId) || doctorId <= 0) {
        return res.status(400).json({ error: 'Valid doctorId is required.' });
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(rawStart)) {
        return res.status(400).json({ error: 'startDate must be YYYY-MM-DD.' });
      }

      const [doc] = await db
        .select()
        .from(doctors)
        .where(and(eq(doctors.id, doctorId), eq(doctors.isActive, true)))
        .limit(1);

      if (!doc) {
        return res.status(404).json({ error: 'Doctor profile not found.' });
      }

      const effectiveStart = rawStart < todayIST ? todayIST : rawStart;
      const [sy, sm, sd] = effectiveStart.split('-').map(Number);
      const startMs = Date.UTC(sy, sm - 1, sd, 12, 0, 0);

      const dateList: string[] = [];
      for (let i = 0; i < daysCount; i++) {
        dateList.push(new Date(startMs + i * 86400_000).toISOString().slice(0, 10));
      }

      const results = await Promise.all(
        dateList.map((d) => getDoctorAvailableSlots(doctorId, d))
      );

      const days = results.map((r) => ({
        date: r.date,
        availableCount: r.slots.filter((s) => s.available).length,
        totalSlots: r.slots.length,
        isAvailableDay: r.isAvailableDay,
        unavailableReason: r.unavailableReason,
      }));

      const nextAvailableDate =
        days.find((d) => d.availableCount > 0)?.date ?? null;

      res.json({
        doctorId,
        startDate: effectiveStart,
        days,
        nextAvailableDate,
      });
    } catch (error) {
      console.error('Slots summary failed:', error);
      res.status(500).json({ error: 'Unable to check upcoming slot summary.' });
    }
  });

  app.post(
    '/api/appointments',
    createRateLimiter(60_000, 12),
    async (req, res) => {
      try {
        await ensureSeeded();
        const parsed = createAppointmentSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({
            error:
              parsed.error.issues[0]?.message ||
              'Please check all appointment details.',
          });
        }

        const data = parsed.data;
        const normalizedMobile = normalizePhone(data.mobile);

        const created = await db.transaction(async (tx) => {
          const [dept] = await tx
            .select()
            .from(departments)
            .where(
              and(
                eq(departments.id, data.departmentId),
                eq(departments.isActive, true),
                eq(departments.isConfirmed, true)
              )
            )
            .limit(1);

          if (!dept) {
            throw Object.assign(new Error('Selected department is unavailable.'), {
              statusCode: 400,
            });
          }

          const [doc] = await tx
            .select()
            .from(doctors)
            .where(and(eq(doctors.id, data.doctorId), eq(doctors.isActive, true)))
            .limit(1);

          if (!doc) {
            throw Object.assign(new Error('Selected doctor is unavailable.'), {
              statusCode: 400,
            });
          }

          // Re-verify slot availability right before reserving
          const availability = await getDoctorAvailableSlots(
            data.doctorId,
            data.appointmentDate
          );
          const matchedSlot = availability.slots.find(
            (s) => s.time === data.slotTime
          );
          if (!matchedSlot || !matchedSlot.available) {
            throw Object.assign(
              new Error(
                'Selected consultation slot is no longer available. Please choose another slot.'
              ),
              { statusCode: 409 }
            );
          }

          // Double-check active booking row inside transaction
          const conflict = await tx
            .select({ id: appointments.id })
            .from(appointments)
            .where(
              and(
                eq(appointments.doctorId, data.doctorId),
                eq(appointments.appointmentDate, data.appointmentDate),
                eq(appointments.slotTime, data.slotTime),
                ne(appointments.status, 'cancelled')
              )
            )
            .limit(1);

          if (conflict.length > 0) {
            throw Object.assign(
              new Error(
                'This consultation slot was just booked. Please select another time.'
              ),
              { statusCode: 409 }
            );
          }

          // Insert patient record
          const [patient] = await tx
            .insert(patients)
            .values({
              fullName: data.fullName,
              mobile: normalizedMobile,
              email: data.email || null,
              ageOrDob: data.ageOrDob,
              preferredLanguage: data.preferredLanguage || null,
              consentGiven: true,
              consentAt: new Date(),
            })
            .returning();

          const dateCompact = data.appointmentDate.replace(/-/g, '');
          const randSuffix = crypto.randomInt(1000, 9999);
          const referenceNumber = `SMH-${dateCompact}-${randSuffix}`;

          const [appt] = await tx
            .insert(appointments)
            .values({
              referenceNumber,
              departmentId: data.departmentId,
              doctorId: data.doctorId,
              patientId: patient.id,
              serviceId: data.serviceId ?? null,
              appointmentType: data.appointmentType,
              appointmentDate: data.appointmentDate,
              slotTime: data.slotTime,
              durationMinutes: availability.slotDurationMinutes,
              status: 'pending',
              reason: data.reason || null,
            })
            .returning();

          await tx.insert(appointmentStatusHistory).values({
            appointmentId: appt.id,
            fromStatus: null,
            toStatus: 'pending',
            changedByRole: 'patient',
            note: 'Appointment request submitted online. Awaiting hospital confirmation.',
          });

          let serviceName: string | null = null;
          if (data.serviceId) {
            const [srv] = await tx
              .select({ name: services.name })
              .from(services)
              .where(eq(services.id, data.serviceId))
              .limit(1);
            serviceName = srv?.name ?? null;
          }

          return {
            appointment: appt,
            departmentName: dept.name,
            doctorName: doc.fullName,
            serviceName,
          };
        });

        // Mirror new appointment into Supabase when configured via Secrets
        const supabaseSync = await syncAppointmentToSupabase({
          reference_number: created.appointment.referenceNumber,
          department_name: created.departmentName,
          doctor_name: created.doctorName,
          service_name: created.serviceName,
          appointment_type: data.appointmentType,
          appointment_date: created.appointment.appointmentDate,
          slot_time: created.appointment.slotTime,
          duration_minutes: created.appointment.durationMinutes,
          status: created.appointment.status,
          patient_name: data.fullName,
          patient_mobile: normalizedMobile,
          patient_email: data.email || null,
          patient_age_or_dob: data.ageOrDob,
          preferred_language: data.preferredLanguage || null,
          reason: data.reason || null,
          consent_given: true,
        });

        res.status(201).json({
          referenceNumber: created.appointment.referenceNumber,
          status: created.appointment.status,
          appointmentDate: created.appointment.appointmentDate,
          slotTime: created.appointment.slotTime,
          appointmentType: created.appointment.appointmentType,
          departmentName: created.departmentName,
          doctorName: created.doctorName,
          supabaseSynced: supabaseSync.synced,
          message:
            'Appointment request received. Please note that your appointment is currently Pending until confirmed by hospital staff.',
        });
      } catch (error: any) {
        if (error?.code === '23505') {
          return res.status(409).json({
            error:
              'This consultation slot was just reserved by another patient. Please select another available slot.',
          });
        }
        if (error?.statusCode) {
          return res.status(error.statusCode).json({ error: error.message });
        }
        console.error('Appointment creation failed:', error);
        res.status(500).json({
          error: 'Could not submit appointment request. Please try again.',
        });
      }
    }
  );

  app.get(
    '/api/appointments/track',
    createRateLimiter(60_000, 20),
    async (req, res) => {
      try {
        const ref = String(req.query.ref || '').trim().toUpperCase();
        const mobile = normalizePhone(String(req.query.mobile || ''));

        if (!ref || mobile.length !== 10) {
          return res.status(400).json({
            error:
              'Both a valid booking reference number and 10-digit mobile number are required.',
          });
        }

        const rows = await db
          .select({
            id: appointments.id,
            referenceNumber: appointments.referenceNumber,
            appointmentType: appointments.appointmentType,
            appointmentDate: appointments.appointmentDate,
            slotTime: appointments.slotTime,
            status: appointments.status,
            patientActionRequest: appointments.patientActionRequest,
            patientActionNote: appointments.patientActionNote,
            createdAt: appointments.createdAt,
            patientMobile: patients.mobile,
            patientName: patients.fullName,
            doctorName: doctors.fullName,
            departmentName: departments.name,
          })
          .from(appointments)
          .innerJoin(patients, eq(appointments.patientId, patients.id))
          .innerJoin(doctors, eq(appointments.doctorId, doctors.id))
          .innerJoin(departments, eq(appointments.departmentId, departments.id))
          .where(eq(appointments.referenceNumber, ref))
          .limit(1);

        if (rows.length === 0 || normalizePhone(rows[0].patientMobile) !== mobile) {
          return res.status(404).json({
            error: 'No appointment found matching that reference and mobile number.',
          });
        }

        const appt = rows[0];
        const history = await db
          .select({
            toStatus: appointmentStatusHistory.toStatus,
            note: appointmentStatusHistory.note,
            createdAt: appointmentStatusHistory.createdAt,
          })
          .from(appointmentStatusHistory)
          .where(eq(appointmentStatusHistory.appointmentId, appt.id))
          .orderBy(desc(appointmentStatusHistory.createdAt));

        res.json({
          referenceNumber: appt.referenceNumber,
          patientName: appt.patientName,
          departmentName: appt.departmentName,
          doctorName: appt.doctorName,
          appointmentType: appt.appointmentType,
          appointmentDate: appt.appointmentDate,
          slotTime: appt.slotTime,
          status: appt.status,
          patientActionRequest: appt.patientActionRequest,
          patientActionNote: appt.patientActionNote,
          history,
        });
      } catch (error) {
        console.error('Track appointment failed:', error);
        res.status(500).json({ error: 'Unable to retrieve appointment status.' });
      }
    }
  );

  app.post(
    '/api/appointments/request-action',
    createRateLimiter(60_000, 10),
    async (req, res) => {
      try {
        const parsed = patientActionSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({
            error:
              parsed.error.issues[0]?.message || 'Invalid request details.',
          });
        }

        const { referenceNumber, mobile, action, note } = parsed.data;
        const normalizedMobile = normalizePhone(mobile);
        const refUpper = referenceNumber.toUpperCase();

        const rows = await db
          .select({
            id: appointments.id,
            status: appointments.status,
            patientMobile: patients.mobile,
          })
          .from(appointments)
          .innerJoin(patients, eq(appointments.patientId, patients.id))
          .where(eq(appointments.referenceNumber, refUpper))
          .limit(1);

        if (
          rows.length === 0 ||
          normalizePhone(rows[0].patientMobile) !== normalizedMobile
        ) {
          return res.status(404).json({
            error: 'No matching appointment found for verification.',
          });
        }

        const appt = rows[0];
        if (['cancelled', 'completed'].includes(appt.status)) {
          return res.status(400).json({
            error: `Cannot request changes for an appointment that is already ${appt.status}.`,
          });
        }

        await db
          .update(appointments)
          .set({
            patientActionRequest: action,
            patientActionNote: note || null,
            updatedAt: new Date(),
          })
          .where(eq(appointments.id, appt.id));

        await db.insert(appointmentStatusHistory).values({
          appointmentId: appt.id,
          fromStatus: appt.status,
          toStatus: appt.status,
          changedByRole: 'patient',
          note:
            action === 'cancel_requested'
              ? `Patient requested cancellation${note ? `: ${note}` : ''}`
              : `Patient requested reschedule${note ? `: ${note}` : ''}`,
        });

        await syncAppointmentStatusToSupabase(refUpper, {
          patient_action_request: action,
          patient_action_note: note || null,
        });

        res.json({
          ok: true,
          message:
            action === 'cancel_requested'
              ? 'Your cancellation request has been sent to hospital reception for processing.'
              : 'Your reschedule request has been received. Reception will contact you to confirm a new slot.',
        });
      } catch (error) {
        console.error('Patient action request failed:', error);
        res.status(500).json({ error: 'Unable to submit your request.' });
      }
    }
  );

  app.post(
    '/api/enquiries',
    createRateLimiter(60_000, 8),
    async (req, res) => {
      try {
        const parsed = enquirySchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({
            error:
              parsed.error.issues[0]?.message || 'Please complete all required fields.',
          });
        }

        const data = parsed.data;
        const [inserted] = await db
          .insert(contactEnquiries)
          .values({
            fullName: data.fullName,
            phone: data.phone,
            email: data.email || null,
            subject: data.subject,
            message: data.message,
            enquiryType: data.enquiryType,
            consentGiven: true,
          })
          .returning();

        res.status(201).json({
          id: inserted.id,
          message:
            'Thank you. Your enquiry has been logged for our reception team.',
        });
      } catch (error) {
        console.error('Enquiry creation failed:', error);
        res.status(500).json({ error: 'Unable to submit enquiry right now.' });
      }
    }
  );

  // ==================== ADMIN / STAFF API ====================

  app.get('/api/admin/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.dbUser });
  });

  app.get(
    '/api/admin/integrations/supabase',
    requireAuth,
    requireStaff,
    async (_req: AuthRequest, res) => {
      try {
        const status = await checkSupabaseStatus();
        res.json(status);
      } catch (error) {
        console.error('Supabase status check failed:', error);
        res.status(500).json({ error: 'Unable to check Supabase status.' });
      }
    }
  );

  app.post(
    '/api/admin/integrations/supabase/sync',
    requireAuth,
    requireStaff,
    async (_req: AuthRequest, res) => {
      try {
        const synced = await backfillAppointmentsToSupabase();
        res.json({ ok: true, synced });
      } catch (error) {
        console.error('Manual Supabase sync failed:', error);
        res.status(500).json({ error: 'Unable to sync appointments to Supabase.' });
      }
    }
  );

  app.get(
    '/api/admin/overview',
    requireAuth,
    requireStaff,
    async (_req: AuthRequest, res) => {
      try {
        const { dateStr: todayIST } = getTodayIST();
        const [allAppts, allDepts, enquiryCountRows, recentAuditRows] =
          await Promise.all([
            db
              .select({
                id: appointments.id,
                status: appointments.status,
                appointmentDate: appointments.appointmentDate,
                departmentId: appointments.departmentId,
              })
              .from(appointments),
            db
              .select({ id: departments.id, name: departments.name })
              .from(departments),
            db
              .select({ count: sql<number>`count(*)::int` })
              .from(contactEnquiries)
              .where(eq(contactEnquiries.status, 'new')),
            db
              .select()
              .from(auditLogs)
              .orderBy(desc(auditLogs.createdAt))
              .limit(12),
          ]);

        const counts = {
          total: allAppts.length,
          pending: 0,
          confirmed: 0,
          rescheduled: 0,
          cancelled: 0,
          completed: 0,
          noShow: 0,
          today: 0,
          newEnquiries: enquiryCountRows[0]?.count ?? 0,
        };

        const deptCounts = new Map<number, number>();
        for (const a of allAppts) {
          if (a.status === 'pending') counts.pending++;
          else if (a.status === 'confirmed') counts.confirmed++;
          else if (a.status === 'rescheduled') counts.rescheduled++;
          else if (a.status === 'cancelled') counts.cancelled++;
          else if (a.status === 'completed') counts.completed++;
          else if (a.status === 'no_show') counts.noShow++;

          if (a.appointmentDate === todayIST && a.status !== 'cancelled') {
            counts.today++;
          }
          deptCounts.set(
            a.departmentId,
            (deptCounts.get(a.departmentId) || 0) + 1
          );
        }

        const departmentStats = allDepts
          .map((d) => ({
            departmentId: d.id,
            departmentName: d.name,
            count: deptCounts.get(d.id) || 0,
          }))
          .sort((a, b) => b.count - a.count);

        res.json({
          todayIST,
          counts,
          departmentStats,
          recentAuditLogs: recentAuditRows,
        });
      } catch (error) {
        console.error('Admin overview failed:', error);
        res.status(500).json({ error: 'Unable to load dashboard overview.' });
      }
    }
  );

  // Appointments Management
  app.get(
    '/api/admin/appointments',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const search = String(req.query.search || '').trim();
        const status = String(req.query.status || '').trim();
        const date = String(req.query.date || '').trim();
        const doctorId = req.query.doctorId ? Number(req.query.doctorId) : null;
        const departmentId = req.query.departmentId
          ? Number(req.query.departmentId)
          : null;

        const conditions = [];
        if (status && status !== 'all') {
          conditions.push(eq(appointments.status, status));
        }
        if (date) {
          conditions.push(eq(appointments.appointmentDate, date));
        }
        if (doctorId) {
          conditions.push(eq(appointments.doctorId, doctorId));
        }
        if (departmentId) {
          conditions.push(eq(appointments.departmentId, departmentId));
        }
        if (search) {
          conditions.push(
            or(
              ilike(appointments.referenceNumber, `%${search}%`),
              ilike(patients.fullName, `%${search}%`),
              ilike(patients.mobile, `%${search}%`)
            )
          );
        }

        const rows = await db
          .select({
            id: appointments.id,
            referenceNumber: appointments.referenceNumber,
            appointmentType: appointments.appointmentType,
            appointmentDate: appointments.appointmentDate,
            slotTime: appointments.slotTime,
            durationMinutes: appointments.durationMinutes,
            status: appointments.status,
            reason: appointments.reason,
            adminNotes: appointments.adminNotes,
            patientActionRequest: appointments.patientActionRequest,
            patientActionNote: appointments.patientActionNote,
            createdAt: appointments.createdAt,
            patientId: patients.id,
            patientName: patients.fullName,
            patientMobile: patients.mobile,
            patientEmail: patients.email,
            patientAgeOrDob: patients.ageOrDob,
            patientLanguage: patients.preferredLanguage,
            doctorId: doctors.id,
            doctorName: doctors.fullName,
            departmentId: departments.id,
            departmentName: departments.name,
          })
          .from(appointments)
          .innerJoin(patients, eq(appointments.patientId, patients.id))
          .innerJoin(doctors, eq(appointments.doctorId, doctors.id))
          .innerJoin(departments, eq(appointments.departmentId, departments.id))
          .where(conditions.length > 0 ? and(...conditions) : undefined)
          .orderBy(desc(appointments.appointmentDate), asc(appointments.slotTime))
          .limit(300);

        res.json({ appointments: rows });
      } catch (error) {
        console.error('Admin appointments fetch failed:', error);
        res.status(500).json({ error: 'Unable to fetch appointments.' });
      }
    }
  );

  app.get(
    '/api/admin/appointments/export',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const rows = await db
          .select({
            referenceNumber: appointments.referenceNumber,
            appointmentDate: appointments.appointmentDate,
            slotTime: appointments.slotTime,
            status: appointments.status,
            appointmentType: appointments.appointmentType,
            departmentName: departments.name,
            doctorName: doctors.fullName,
            patientName: patients.fullName,
            patientMobile: patients.mobile,
            patientAgeOrDob: patients.ageOrDob,
          })
          .from(appointments)
          .innerJoin(patients, eq(appointments.patientId, patients.id))
          .innerJoin(doctors, eq(appointments.doctorId, doctors.id))
          .innerJoin(departments, eq(appointments.departmentId, departments.id))
          .orderBy(desc(appointments.appointmentDate), asc(appointments.slotTime));

        const header = [
          'Reference',
          'Date',
          'Time',
          'Status',
          'Type',
          'Department',
          'Doctor',
          'Patient Name',
          'Mobile',
          'Age/DOB',
        ]
          .map(escapeCsvCell)
          .join(',');

        const lines = rows.map((r) =>
          [
            r.referenceNumber,
            r.appointmentDate,
            r.slotTime,
            r.status,
            r.appointmentType,
            r.departmentName,
            r.doctorName,
            r.patientName,
            r.patientMobile,
            r.patientAgeOrDob,
          ]
            .map(escapeCsvCell)
            .join(',')
        );

        await writeAuditLog({
          actorUserId: req.dbUser?.id,
          actorEmail: req.dbUser?.email || 'unknown',
          action: 'EXPORT_APPOINTMENTS_CSV',
          entityType: 'appointments',
          entityId: 'all',
          details: `Exported ${rows.length} rows`,
          ipAddress: req.ip,
        });

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="sahyaadri-appointments.csv"'
        );
        res.send([header, ...lines].join('\n'));
      } catch (error) {
        console.error('Export failed:', error);
        res.status(500).json({ error: 'Unable to export appointment report.' });
      }
    }
  );

  app.patch(
    '/api/admin/appointments/:id',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const bodySchema = z.object({
          status: z.enum([
            'pending',
            'confirmed',
            'rescheduled',
            'cancelled',
            'completed',
            'no_show',
          ]),
          departmentId: z.number().int().positive().optional(),
          doctorId: z.number().int().positive().optional(),
          appointmentType: z.enum(['new', 'followup']).optional(),
          appointmentDate: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/)
            .optional(),
          slotTime: z
            .string()
            .regex(/^\d{2}:\d{2}$/)
            .optional(),
          reason: z.string().trim().max(400).optional().or(z.literal('')),
          adminNotes: z.string().max(500).optional(),
          patientName: z.string().trim().min(2).max(120).optional(),
          patientMobile: z
            .string()
            .trim()
            .refine((v) => normalizePhone(v).length === 10, {
              message: 'Enter a valid 10-digit Indian mobile number.',
            })
            .optional(),
          patientEmail: z
            .string()
            .trim()
            .email()
            .max(150)
            .optional()
            .or(z.literal('')),
          patientAgeOrDob: z.string().trim().min(1).max(30).optional(),
          preferredLanguage: z.string().trim().max(40).optional().or(z.literal('')),
        });

        const parsed = bodySchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({
            error: parsed.error.issues[0]?.message || 'Invalid appointment update.',
          });
        }

        const data = parsed.data;

        const result = await db.transaction(async (tx) => {
          const [existing] = await tx
            .select()
            .from(appointments)
            .where(eq(appointments.id, id))
            .limit(1);

          if (!existing) {
            throw Object.assign(new Error('Appointment not found.'), {
              statusCode: 404,
            });
          }

          const targetDeptId = data.departmentId ?? existing.departmentId;
          const targetDoctorId = data.doctorId ?? existing.doctorId;
          const targetType = data.appointmentType ?? existing.appointmentType;
          const targetDate = data.appointmentDate || existing.appointmentDate;
          const targetTime = data.slotTime || existing.slotTime;

          const [dept] = await tx
            .select({ id: departments.id, name: departments.name })
            .from(departments)
            .where(eq(departments.id, targetDeptId))
            .limit(1);
          if (!dept) {
            throw Object.assign(new Error('Selected department was not found.'), {
              statusCode: 400,
            });
          }

          const [doc] = await tx
            .select({ id: doctors.id, fullName: doctors.fullName })
            .from(doctors)
            .where(eq(doctors.id, targetDoctorId))
            .limit(1);
          if (!doc) {
            throw Object.assign(new Error('Selected doctor was not found.'), {
              statusCode: 400,
            });
          }

          const slotChanged =
            targetDoctorId !== existing.doctorId ||
            targetDate !== existing.appointmentDate ||
            targetTime !== existing.slotTime;

          if (data.status !== 'cancelled' && slotChanged) {
            const availability = await getDoctorAvailableSlots(
              targetDoctorId,
              targetDate
            );
            const slotObj = availability.slots.find((s) => s.time === targetTime);
            if (!slotObj || !slotObj.available) {
              throw Object.assign(
                new Error('Target consultation slot is unavailable.'),
                { statusCode: 409 }
              );
            }
          }

          // Update patient details if provided
          let updatedPatient:
            | {
                fullName: string;
                mobile: string;
                email: string | null;
                ageOrDob: string;
                preferredLanguage: string | null;
              }
            | undefined;

          if (
            data.patientName !== undefined ||
            data.patientMobile !== undefined ||
            data.patientEmail !== undefined ||
            data.patientAgeOrDob !== undefined ||
            data.preferredLanguage !== undefined
          ) {
            const [currPatient] = await tx
              .select()
              .from(patients)
              .where(eq(patients.id, existing.patientId))
              .limit(1);

            if (currPatient) {
              const [p] = await tx
                .update(patients)
                .set({
                  fullName: data.patientName ?? currPatient.fullName,
                  mobile: data.patientMobile
                    ? normalizePhone(data.patientMobile)
                    : currPatient.mobile,
                  email:
                    data.patientEmail !== undefined
                      ? data.patientEmail || null
                      : currPatient.email,
                  ageOrDob: data.patientAgeOrDob ?? currPatient.ageOrDob,
                  preferredLanguage:
                    data.preferredLanguage !== undefined
                      ? data.preferredLanguage || null
                      : currPatient.preferredLanguage,
                })
                .where(eq(patients.id, existing.patientId))
                .returning();
              updatedPatient = p;
            }
          }

          const [updated] = await tx
            .update(appointments)
            .set({
              departmentId: targetDeptId,
              doctorId: targetDoctorId,
              appointmentType: targetType,
              status: data.status,
              appointmentDate: targetDate,
              slotTime: targetTime,
              reason:
                data.reason !== undefined ? data.reason || null : existing.reason,
              adminNotes: data.adminNotes ?? existing.adminNotes,
              patientActionRequest: null,
              updatedAt: new Date(),
            })
            .where(eq(appointments.id, id))
            .returning();

          await tx.insert(appointmentStatusHistory).values({
            appointmentId: id,
            fromStatus: existing.status,
            toStatus: data.status,
            changedByUserId: req.dbUser?.id ?? null,
            changedByRole: req.dbUser?.role || 'staff',
            note:
              data.adminNotes ||
              `Updated by staff (${existing.status} -> ${data.status})`,
          });

          return {
            appointment: updated,
            departmentName: dept.name,
            doctorName: doc.fullName,
            updatedPatient,
          };
        });

        await writeAuditLog({
          actorUserId: req.dbUser?.id,
          actorEmail: req.dbUser?.email || 'unknown',
          action: `UPDATE_APPOINTMENT_${data.status.toUpperCase()}`,
          entityType: 'appointment',
          entityId: id,
          details: `Ref ${result.appointment.referenceNumber} -> ${result.appointment.status} (${result.appointment.appointmentDate} ${result.appointment.slotTime})`,
          ipAddress: req.ip,
        });

        await syncAppointmentStatusToSupabase(result.appointment.referenceNumber, {
          department_name: result.departmentName,
          doctor_name: result.doctorName,
          appointment_type: result.appointment.appointmentType,
          status: result.appointment.status,
          appointment_date: result.appointment.appointmentDate,
          slot_time: result.appointment.slotTime,
          reason: result.appointment.reason ?? null,
          admin_notes: result.appointment.adminNotes ?? null,
          patient_action_request: null,
          ...(result.updatedPatient
            ? {
                patient_name: result.updatedPatient.fullName,
                patient_mobile: result.updatedPatient.mobile,
                patient_email: result.updatedPatient.email,
                patient_age_or_dob: result.updatedPatient.ageOrDob,
                preferred_language: result.updatedPatient.preferredLanguage,
              }
            : {}),
        });

        res.json({ appointment: result.appointment });
      } catch (error: any) {
        if (error?.code === '23505') {
          return res.status(409).json({
            error: 'Target slot is already occupied by another active appointment.',
          });
        }
        if (error?.statusCode) {
          return res.status(error.statusCode).json({ error: error.message });
        }
        console.error('Update appointment failed:', error);
        res.status(500).json({ error: 'Unable to update appointment.' });
      }
    }
  );

  // Doctors, Schedules & Leaves
  app.get(
    '/api/admin/doctors',
    requireAuth,
    requireStaff,
    async (_req, res) => {
      try {
        const [docRows, schedRows, leaveRows, deptRows] = await Promise.all([
          db.select().from(doctors).orderBy(asc(doctors.fullName)),
          db
            .select()
            .from(doctorSchedules)
            .orderBy(asc(doctorSchedules.dayOfWeek), asc(doctorSchedules.startTime)),
          db.select().from(doctorLeaves).orderBy(desc(doctorLeaves.leaveDate)),
          db.select().from(departments).orderBy(asc(departments.name)),
        ]);
        res.json({
          doctors: docRows,
          schedules: schedRows,
          leaves: leaveRows,
          departments: deptRows,
        });
      } catch (error) {
        console.error('Fetch admin doctors failed:', error);
        res.status(500).json({ error: 'Unable to load doctors.' });
      }
    }
  );

  app.post(
    '/api/admin/doctors',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const schema = z.object({
          fullName: z.string().trim().min(2).max(120),
          qualifications: z.string().trim().min(2).max(180),
          specialization: z.string().trim().min(2).max(120),
          departmentId: z.number().int().positive(),
          experienceYears: z.number().int().min(0).max(70).nullable().optional(),
          consultationFee: z.number().int().min(0).max(50000).nullable().optional(),
          languagesSpoken: z.string().trim().max(200).default('English, Kannada'),
          biography: z.string().trim().max(2000).default(''),
          photoUrl: z
            .string()
            .trim()
            .refine((v) => isValidSafeUrl(v), 'Invalid photo URL')
            .nullable()
            .optional(),
          isVerified: z.boolean().default(true),
          isActive: z.boolean().default(true),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message });
        }

        const [doc] = await db
          .insert(doctors)
          .values({
            ...parsed.data,
            photoUrl: parsed.data.photoUrl || null,
            experienceYears: parsed.data.experienceYears ?? null,
            consultationFee: parsed.data.consultationFee ?? null,
            isSample: false,
          })
          .returning();

        // Default Mon-Sat OPD slot template so schedules are immediately configurable
        for (let day = 1; day <= 6; day++) {
          await db.insert(doctorSchedules).values({
            doctorId: doc.id,
            dayOfWeek: day,
            startTime: '10:00',
            endTime: '17:00',
            breakStart: '13:00',
            breakEnd: '14:00',
            slotDurationMinutes: 15,
            isActive: true,
          });
        }

        await writeAuditLog({
          actorUserId: req.dbUser?.id,
          actorEmail: req.dbUser?.email || 'unknown',
          action: 'CREATE_DOCTOR',
          entityType: 'doctor',
          entityId: doc.id,
          details: doc.fullName,
          ipAddress: req.ip,
        });

        res.status(201).json({ doctor: doc });
      } catch (error) {
        console.error('Create doctor failed:', error);
        res.status(500).json({ error: 'Unable to create doctor profile.' });
      }
    }
  );

  app.put(
    '/api/admin/doctors/:id',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const schema = z.object({
          fullName: z.string().trim().min(2).max(120),
          qualifications: z.string().trim().min(2).max(180),
          specialization: z.string().trim().min(2).max(120),
          departmentId: z.number().int().positive(),
          experienceYears: z.number().int().min(0).max(70).nullable().optional(),
          consultationFee: z.number().int().min(0).max(50000).nullable().optional(),
          languagesSpoken: z.string().trim().max(200),
          biography: z.string().trim().max(2000),
          photoUrl: z
            .string()
            .trim()
            .refine((v) => isValidSafeUrl(v), 'Invalid photo URL')
            .nullable()
            .optional(),
          isVerified: z.boolean(),
          isSample: z.boolean().optional(),
          isActive: z.boolean(),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message });
        }

        const [updated] = await db
          .update(doctors)
          .set({
            ...parsed.data,
            photoUrl: parsed.data.photoUrl || null,
            experienceYears: parsed.data.experienceYears ?? null,
            consultationFee: parsed.data.consultationFee ?? null,
            updatedAt: new Date(),
          })
          .where(eq(doctors.id, id))
          .returning();

        if (!updated) {
          return res.status(404).json({ error: 'Doctor not found.' });
        }

        await writeAuditLog({
          actorUserId: req.dbUser?.id,
          actorEmail: req.dbUser?.email || 'unknown',
          action: 'UPDATE_DOCTOR',
          entityType: 'doctor',
          entityId: id,
          details: updated.fullName,
          ipAddress: req.ip,
        });

        res.json({ doctor: updated });
      } catch (error) {
        console.error('Update doctor failed:', error);
        res.status(500).json({ error: 'Unable to update doctor.' });
      }
    }
  );

  app.delete(
    '/api/admin/doctors/samples',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const sampleDocs = await db
          .select({ id: doctors.id })
          .from(doctors)
          .where(eq(doctors.isSample, true));

        let removed = 0;
        let deactivated = 0;
        for (const s of sampleDocs) {
          const appts = await db
            .select({ id: appointments.id })
            .from(appointments)
            .where(eq(appointments.doctorId, s.id))
            .limit(1);
          if (appts.length === 0) {
            await db.delete(doctors).where(eq(doctors.id, s.id));
            removed++;
          } else {
            await db
              .update(doctors)
              .set({ isActive: false, updatedAt: new Date() })
              .where(eq(doctors.id, s.id));
            deactivated++;
          }
        }

        await db
          .insert(websiteSettings)
          .values({ settingKey: 'samples_cleared', settingValue: 'true' })
          .onConflictDoUpdate({
            target: websiteSettings.settingKey,
            set: { settingValue: 'true', updatedAt: new Date() },
          });

        await writeAuditLog({
          actorUserId: req.dbUser?.id,
          actorEmail: req.dbUser?.email || 'unknown',
          action: 'CLEAR_SAMPLE_DOCTORS',
          entityType: 'doctor',
          entityId: 'samples',
          details: `Removed ${removed}, deactivated ${deactivated}`,
          ipAddress: req.ip,
        });

        res.json({ ok: true, removed, deactivated });
      } catch (error) {
        console.error('Clear sample doctors failed:', error);
        res.status(500).json({ error: 'Unable to remove sample profiles.' });
      }
    }
  );

  app.delete(
    '/api/admin/doctors/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const existingAppts = await db
          .select({ id: appointments.id })
          .from(appointments)
          .where(eq(appointments.doctorId, id))
          .limit(1);

        if (existingAppts.length > 0) {
          await db
            .update(doctors)
            .set({ isActive: false, updatedAt: new Date() })
            .where(eq(doctors.id, id));
          return res.json({
            ok: true,
            deactivated: true,
            message:
              'Doctor has historical appointments and has been deactivated instead of permanently deleted.',
          });
        }

        await db.delete(doctors).where(eq(doctors.id, id));
        await writeAuditLog({
          actorUserId: req.dbUser?.id,
          actorEmail: req.dbUser?.email || 'unknown',
          action: 'DELETE_DOCTOR',
          entityType: 'doctor',
          entityId: id,
          ipAddress: req.ip,
        });
        res.json({ ok: true });
      } catch (error) {
        console.error('Delete doctor failed:', error);
        res.status(500).json({ error: 'Unable to delete doctor.' });
      }
    }
  );

  app.put(
    '/api/admin/doctors/:id/schedules',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const doctorId = Number(req.params.id);
        const schema = z.object({
          schedules: z.array(
            z.object({
              dayOfWeek: z.number().int().min(0).max(6),
              startTime: z.string().regex(/^\d{2}:\d{2}$/),
              endTime: z.string().regex(/^\d{2}:\d{2}$/),
              breakStart: z
                .string()
                .regex(/^\d{2}:\d{2}$/)
                .nullable()
                .optional()
                .or(z.literal('')),
              breakEnd: z
                .string()
                .regex(/^\d{2}:\d{2}$/)
                .nullable()
                .optional()
                .or(z.literal('')),
              slotDurationMinutes: z.number().int().min(5).max(120).default(15),
              isActive: z.boolean().default(true),
            })
          ),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message });
        }

        await db.transaction(async (tx) => {
          await tx
            .delete(doctorSchedules)
            .where(eq(doctorSchedules.doctorId, doctorId));

          for (const item of parsed.data.schedules) {
            await tx.insert(doctorSchedules).values({
              doctorId,
              dayOfWeek: item.dayOfWeek,
              startTime: item.startTime,
              endTime: item.endTime,
              breakStart: item.breakStart || null,
              breakEnd: item.breakEnd || null,
              slotDurationMinutes: item.slotDurationMinutes,
              isActive: item.isActive,
            });
          }
        });

        await writeAuditLog({
          actorUserId: req.dbUser?.id,
          actorEmail: req.dbUser?.email || 'unknown',
          action: 'UPDATE_DOCTOR_SCHEDULE',
          entityType: 'doctor',
          entityId: doctorId,
          details: `${parsed.data.schedules.length} schedule blocks saved`,
          ipAddress: req.ip,
        });

        res.json({ ok: true });
      } catch (error) {
        console.error('Update schedules failed:', error);
        res.status(500).json({ error: 'Unable to update consultation schedules.' });
      }
    }
  );

  app.post(
    '/api/admin/leaves',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const schema = z.object({
          doctorId: z.number().int().positive().nullable().optional(),
          leaveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          endDate: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/)
            .nullable()
            .optional()
            .or(z.literal('')),
          reason: z.string().trim().min(2).max(200),
          isHospitalHoliday: z.boolean().default(false),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message });
        }

        const [leave] = await db
          .insert(doctorLeaves)
          .values({
            doctorId: parsed.data.isHospitalHoliday
              ? null
              : parsed.data.doctorId ?? null,
            leaveDate: parsed.data.leaveDate,
            endDate: parsed.data.endDate || null,
            reason: parsed.data.reason,
            isHospitalHoliday: parsed.data.isHospitalHoliday,
          })
          .returning();

        await writeAuditLog({
          actorUserId: req.dbUser?.id,
          actorEmail: req.dbUser?.email || 'unknown',
          action: 'CREATE_LEAVE_OR_BLOCKED_DATE',
          entityType: 'doctor_leave',
          entityId: leave.id,
          details: `${leave.leaveDate} (${leave.reason})`,
          ipAddress: req.ip,
        });

        res.status(201).json({ leave });
      } catch (error) {
        console.error('Create leave failed:', error);
        res.status(500).json({ error: 'Unable to save leave/blocked date.' });
      }
    }
  );

  app.delete(
    '/api/admin/leaves/:id',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        await db.delete(doctorLeaves).where(eq(doctorLeaves.id, id));
        res.json({ ok: true });
      } catch (error) {
        console.error('Delete leave failed:', error);
        res.status(500).json({ error: 'Unable to delete leave record.' });
      }
    }
  );

  // Departments CRUD
  app.get(
    '/api/admin/departments',
    requireAuth,
    requireStaff,
    async (_req, res) => {
      const rows = await db
        .select()
        .from(departments)
        .orderBy(asc(departments.displayOrder), asc(departments.name));
      res.json({ departments: rows });
    }
  );

  app.post(
    '/api/admin/departments',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const schema = z.object({
          name: z.string().trim().min(2).max(120),
          description: z.string().trim().min(5).max(1000),
          iconName: z.string().trim().max(50).default('Stethoscope'),
          imageUrl: z
            .string()
            .trim()
            .refine((v) => isValidSafeUrl(v), 'Invalid image URL')
            .nullable()
            .optional(),
          isConfirmed: z.boolean().default(true),
          isActive: z.boolean().default(true),
          displayOrder: z.number().int().default(50),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message });
        }

        const slug = `${slugify(parsed.data.name)}-${crypto.randomInt(10, 99)}`;
        const [created] = await db
          .insert(departments)
          .values({
            ...parsed.data,
            slug,
            imageUrl: parsed.data.imageUrl || null,
          })
          .returning();

        await writeAuditLog({
          actorUserId: req.dbUser?.id,
          actorEmail: req.dbUser?.email || 'unknown',
          action: 'CREATE_DEPARTMENT',
          entityType: 'department',
          entityId: created.id,
          details: created.name,
          ipAddress: req.ip,
        });

        res.status(201).json({ department: created });
      } catch (error) {
        console.error('Create department failed:', error);
        res.status(500).json({ error: 'Unable to create department.' });
      }
    }
  );

  app.put(
    '/api/admin/departments/:id',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const schema = z.object({
          name: z.string().trim().min(2).max(120),
          description: z.string().trim().min(5).max(1000),
          iconName: z.string().trim().max(50),
          imageUrl: z
            .string()
            .trim()
            .refine((v) => isValidSafeUrl(v), 'Invalid image URL')
            .nullable()
            .optional(),
          isConfirmed: z.boolean(),
          isActive: z.boolean(),
          displayOrder: z.number().int(),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message });
        }

        const [updated] = await db
          .update(departments)
          .set({
            ...parsed.data,
            imageUrl: parsed.data.imageUrl || null,
            updatedAt: new Date(),
          })
          .where(eq(departments.id, id))
          .returning();

        res.json({ department: updated });
      } catch (error) {
        console.error('Update department failed:', error);
        res.status(500).json({ error: 'Unable to update department.' });
      }
    }
  );

  app.delete(
    '/api/admin/departments/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const linkedDocs = await db
          .select({ id: doctors.id })
          .from(doctors)
          .where(eq(doctors.departmentId, id))
          .limit(1);

        if (linkedDocs.length > 0) {
          await db
            .update(departments)
            .set({ isActive: false, updatedAt: new Date() })
            .where(eq(departments.id, id));
          return res.json({
            ok: true,
            deactivated: true,
            message:
              'Department has assigned doctors and was deactivated instead of deleted.',
          });
        }

        await db.delete(departments).where(eq(departments.id, id));
        res.json({ ok: true });
      } catch (error) {
        console.error('Delete department failed:', error);
        res.status(500).json({ error: 'Unable to delete department.' });
      }
    }
  );

  // Services CRUD
  app.get(
    '/api/admin/services',
    requireAuth,
    requireStaff,
    async (_req, res) => {
      const rows = await db
        .select()
        .from(services)
        .orderBy(asc(services.category), asc(services.name));
      res.json({ services: rows });
    }
  );

  app.post(
    '/api/admin/services',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const schema = z.object({
          name: z.string().trim().min(2).max(140),
          category: z.enum([
            'surgical',
            'medical',
            'diagnostic',
            'laboratory',
            'therapy',
            'facility',
            'insurance',
          ]),
          description: z.string().trim().min(5).max(1200),
          departmentId: z.number().int().positive().nullable().optional(),
          doctorId: z.number().int().positive().nullable().optional(),
          estimatedDurationMinutes: z
            .number()
            .int()
            .positive()
            .nullable()
            .optional(),
          priceInr: z.number().int().min(0).nullable().optional(),
          requiresConsultation: z.boolean().default(false),
          requiresDoctorApproval: z.boolean().default(false),
          isBookable: z.boolean().default(true),
          isActive: z.boolean().default(true),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message });
        }

        const slug = `${slugify(parsed.data.name)}-${crypto.randomInt(10, 99)}`;
        const [created] = await db
          .insert(services)
          .values({
            ...parsed.data,
            slug,
            departmentId: parsed.data.departmentId ?? null,
            doctorId: parsed.data.doctorId ?? null,
            estimatedDurationMinutes: parsed.data.estimatedDurationMinutes ?? null,
            priceInr: parsed.data.priceInr ?? null,
          })
          .returning();

        await writeAuditLog({
          actorUserId: req.dbUser?.id,
          actorEmail: req.dbUser?.email || 'unknown',
          action: 'CREATE_SERVICE',
          entityType: 'service',
          entityId: created.id,
          details: created.name,
          ipAddress: req.ip,
        });

        res.status(201).json({ service: created });
      } catch (error) {
        console.error('Create service failed:', error);
        res.status(500).json({ error: 'Unable to create service.' });
      }
    }
  );

  app.put(
    '/api/admin/services/:id',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const schema = z.object({
          name: z.string().trim().min(2).max(140),
          category: z.enum([
            'surgical',
            'medical',
            'diagnostic',
            'laboratory',
            'therapy',
            'facility',
            'insurance',
          ]),
          description: z.string().trim().min(5).max(1200),
          departmentId: z.number().int().positive().nullable().optional(),
          doctorId: z.number().int().positive().nullable().optional(),
          estimatedDurationMinutes: z
            .number()
            .int()
            .positive()
            .nullable()
            .optional(),
          priceInr: z.number().int().min(0).nullable().optional(),
          requiresConsultation: z.boolean(),
          requiresDoctorApproval: z.boolean(),
          isBookable: z.boolean(),
          isActive: z.boolean(),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message });
        }

        const [updated] = await db
          .update(services)
          .set({
            ...parsed.data,
            departmentId: parsed.data.departmentId ?? null,
            doctorId: parsed.data.doctorId ?? null,
            estimatedDurationMinutes: parsed.data.estimatedDurationMinutes ?? null,
            priceInr: parsed.data.priceInr ?? null,
            updatedAt: new Date(),
          })
          .where(eq(services.id, id))
          .returning();

        res.json({ service: updated });
      } catch (error) {
        console.error('Update service failed:', error);
        res.status(500).json({ error: 'Unable to update service.' });
      }
    }
  );

  app.delete(
    '/api/admin/services/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        await db.delete(services).where(eq(services.id, id));
        res.json({ ok: true });
      } catch (error) {
        console.error('Delete service failed:', error);
        res.status(500).json({ error: 'Unable to delete service.' });
      }
    }
  );

  // Facilities CRUD
  app.get(
    '/api/admin/facilities',
    requireAuth,
    requireStaff,
    async (_req, res) => {
      const rows = await db
        .select()
        .from(hospitalFacilities)
        .orderBy(asc(hospitalFacilities.displayOrder));
      res.json({ facilities: rows });
    }
  );

  app.post(
    '/api/admin/facilities',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const schema = z.object({
          name: z.string().trim().min(2).max(140),
          category: z.string().trim().min(2).max(60),
          description: z.string().trim().min(5).max(1000),
          iconName: z.string().trim().max(50).default('Building2'),
          imageUrl: z
            .string()
            .trim()
            .refine((v) => isValidSafeUrl(v), 'Invalid image URL')
            .nullable()
            .optional(),
          is24x7: z.boolean().default(false),
          isVerified: z.boolean().default(true),
          displayOrder: z.number().int().default(10),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message });
        }
        const slug = `${slugify(parsed.data.name)}-${crypto.randomInt(10, 99)}`;
        const [created] = await db
          .insert(hospitalFacilities)
          .values({
            ...parsed.data,
            slug,
            imageUrl: parsed.data.imageUrl || null,
          })
          .returning();
        res.status(201).json({ facility: created });
      } catch (error) {
        res.status(500).json({ error: 'Unable to create facility.' });
      }
    }
  );

  app.put(
    '/api/admin/facilities/:id',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const schema = z.object({
          name: z.string().trim().min(2).max(140),
          category: z.string().trim().min(2).max(60),
          description: z.string().trim().min(5).max(1000),
          iconName: z.string().trim().max(50),
          imageUrl: z
            .string()
            .trim()
            .refine((v) => isValidSafeUrl(v), 'Invalid image URL')
            .nullable()
            .optional(),
          is24x7: z.boolean(),
          isVerified: z.boolean(),
          displayOrder: z.number().int(),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message });
        }
        const [updated] = await db
          .update(hospitalFacilities)
          .set({
            ...parsed.data,
            imageUrl: parsed.data.imageUrl || null,
            updatedAt: new Date(),
          })
          .where(eq(hospitalFacilities.id, id))
          .returning();
        res.json({ facility: updated });
      } catch (error) {
        res.status(500).json({ error: 'Unable to update facility.' });
      }
    }
  );

  app.delete(
    '/api/admin/facilities/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      const id = Number(req.params.id);
      await db.delete(hospitalFacilities).where(eq(hospitalFacilities.id, id));
      res.json({ ok: true });
    }
  );

  // Insurance Providers CRUD
  app.get(
    '/api/admin/insurance',
    requireAuth,
    requireStaff,
    async (_req, res) => {
      const rows = await db
        .select()
        .from(insuranceProviders)
        .orderBy(asc(insuranceProviders.companyName));
      res.json({ providers: rows });
    }
  );

  app.post(
    '/api/admin/insurance',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const schema = z.object({
          companyName: z.string().trim().min(2).max(140),
          tpaName: z.string().trim().max(140).nullable().optional(),
          cashlessAvailable: z.boolean().default(false),
          coverageDetails: z.string().trim().min(3).max(1000),
          requiredDocuments: z.string().trim().min(3).max(1000),
          contactInfo: z.string().trim().max(240).nullable().optional(),
          isActive: z.boolean().default(true),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message });
        }
        const [created] = await db
          .insert(insuranceProviders)
          .values({
            ...parsed.data,
            tpaName: parsed.data.tpaName || null,
            contactInfo: parsed.data.contactInfo || null,
          })
          .returning();
        res.status(201).json({ provider: created });
      } catch (error) {
        res.status(500).json({ error: 'Unable to add insurance provider.' });
      }
    }
  );

  app.delete(
    '/api/admin/insurance/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      const id = Number(req.params.id);
      await db.delete(insuranceProviders).where(eq(insuranceProviders.id, id));
      res.json({ ok: true });
    }
  );

  // Gallery CRUD
  app.get(
    '/api/admin/gallery',
    requireAuth,
    requireStaff,
    async (_req, res) => {
      const rows = await db
        .select()
        .from(galleryImages)
        .orderBy(asc(galleryImages.displayOrder), desc(galleryImages.createdAt));
      res.json({ images: rows });
    }
  );

  app.post(
    '/api/admin/gallery',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const schema = z.object({
          title: z.string().trim().min(2).max(140),
          category: z.enum([
            'exterior',
            'reception',
            'consultation',
            'departments',
            'facilities',
            'infrastructure',
          ]),
          imageUrl: z
            .string()
            .trim()
            .min(1)
            .refine((v) => isValidSafeUrl(v), 'Invalid image URL'),
          caption: z.string().trim().max(400).nullable().optional(),
          isApproved: z.boolean().default(true),
          displayOrder: z.number().int().default(10),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message });
        }
        const [created] = await db
          .insert(galleryImages)
          .values({
            ...parsed.data,
            caption: parsed.data.caption || null,
          })
          .returning();
        res.status(201).json({ image: created });
      } catch (error) {
        res.status(500).json({ error: 'Unable to save gallery image.' });
      }
    }
  );

  app.delete(
    '/api/admin/gallery/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      const id = Number(req.params.id);
      await db.delete(galleryImages).where(eq(galleryImages.id, id));
      res.json({ ok: true });
    }
  );

  // Testimonials CRUD (Only verified & published appear publicly)
  app.get(
    '/api/admin/testimonials',
    requireAuth,
    requireStaff,
    async (_req, res) => {
      const rows = await db
        .select()
        .from(testimonials)
        .orderBy(desc(testimonials.createdAt));
      res.json({ testimonials: rows });
    }
  );

  app.post(
    '/api/admin/testimonials',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const schema = z.object({
          patientName: z.string().trim().min(2).max(120),
          departmentName: z.string().trim().min(2).max(120),
          quote: z.string().trim().min(10).max(800),
          visitDate: z.string().trim().max(40).nullable().optional(),
          isVerified: z.boolean().default(false),
          isPublished: z.boolean().default(false),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message });
        }
        const [created] = await db
          .insert(testimonials)
          .values({
            ...parsed.data,
            visitDate: parsed.data.visitDate || null,
          })
          .returning();
        res.status(201).json({ testimonial: created });
      } catch (error) {
        res.status(500).json({ error: 'Unable to save testimonial.' });
      }
    }
  );

  app.patch(
    '/api/admin/testimonials/:id',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      const id = Number(req.params.id);
      const isVerified = Boolean(req.body?.isVerified);
      const isPublished = Boolean(req.body?.isPublished) && isVerified;
      const [updated] = await db
        .update(testimonials)
        .set({ isVerified, isPublished })
        .where(eq(testimonials.id, id))
        .returning();
      res.json({ testimonial: updated });
    }
  );

  app.delete(
    '/api/admin/testimonials/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      const id = Number(req.params.id);
      await db.delete(testimonials).where(eq(testimonials.id, id));
      res.json({ ok: true });
    }
  );

  // Enquiries Management
  app.get(
    '/api/admin/enquiries',
    requireAuth,
    requireStaff,
    async (_req, res) => {
      const rows = await db
        .select()
        .from(contactEnquiries)
        .orderBy(desc(contactEnquiries.createdAt))
        .limit(200);
      res.json({ enquiries: rows });
    }
  );

  app.patch(
    '/api/admin/enquiries/:id',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      const id = Number(req.params.id);
      const schema = z.object({
        status: z.enum(['new', 'in_progress', 'resolved']),
        staffNotes: z.string().max(600).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message });
      }
      const [updated] = await db
        .update(contactEnquiries)
        .set({
          status: parsed.data.status,
          staffNotes: parsed.data.staffNotes ?? null,
          updatedAt: new Date(),
        })
        .where(eq(contactEnquiries.id, id))
        .returning();
      res.json({ enquiry: updated });
    }
  );

  // Website Settings Management
  app.put(
    '/api/admin/settings',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const schema = z.record(z.string(), z.string().max(4000));
        const parsed = schema.safeParse(req.body?.settings || req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'Invalid settings payload.' });
        }

        for (const [key, value] of Object.entries(parsed.data)) {
          if (key === 'logo_url' && value && !isValidSafeUrl(value)) {
            return res.status(400).json({ error: 'Invalid official logo URL.' });
          }
          await db
            .insert(websiteSettings)
            .values({
              settingKey: key,
              settingValue: value,
              updatedAt: new Date(),
            })
            .onConflictDoUpdate({
              target: websiteSettings.settingKey,
              set: { settingValue: value, updatedAt: new Date() },
            });
        }

        await writeAuditLog({
          actorUserId: req.dbUser?.id,
          actorEmail: req.dbUser?.email || 'unknown',
          action: 'UPDATE_WEBSITE_SETTINGS',
          entityType: 'website_settings',
          entityId: 'global',
          details: `Updated keys: ${Object.keys(parsed.data).join(', ')}`,
          ipAddress: req.ip,
        });

        res.json({ ok: true });
      } catch (error) {
        console.error('Update settings failed:', error);
        res.status(500).json({ error: 'Unable to update website settings.' });
      }
    }
  );

  // Patients Directory (Authorized staff only, audited)
  app.get(
    '/api/admin/patients',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      const search = String(req.query.search || '').trim();
      const rows = await db
        .select()
        .from(patients)
        .where(
          search
            ? or(
                ilike(patients.fullName, `%${search}%`),
                ilike(patients.mobile, `%${search}%`)
              )
            : undefined
        )
        .orderBy(desc(patients.createdAt))
        .limit(200);
      res.json({ patients: rows });
    }
  );

  // Staff Users & Audit Logs (Admin only)
  app.get(
    '/api/admin/users',
    requireAuth,
    requireAdmin,
    async (_req, res) => {
      const [userRows, logs] = await Promise.all([
        db.select().from(users).orderBy(asc(users.createdAt)),
        db
          .select()
          .from(auditLogs)
          .orderBy(desc(auditLogs.createdAt))
          .limit(100),
      ]);
      res.json({ users: userRows, auditLogs: logs });
    }
  );

  app.patch(
    '/api/admin/users/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const id = Number(req.params.id);
        const schema = z.object({
          role: z.enum(['super_admin', 'admin', 'staff', 'pending']),
          isActive: z.boolean(),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'Invalid role update.' });
        }

        if (req.dbUser?.id === id && !parsed.data.isActive) {
          return res
            .status(400)
            .json({ error: 'You cannot deactivate your own active session.' });
        }

        const [updated] = await db
          .update(users)
          .set({
            role: parsed.data.role,
            isActive: parsed.data.isActive,
            updatedAt: new Date(),
          })
          .where(eq(users.id, id))
          .returning();

        await writeAuditLog({
          actorUserId: req.dbUser?.id,
          actorEmail: req.dbUser?.email || 'unknown',
          action: 'UPDATE_STAFF_ROLE',
          entityType: 'user',
          entityId: id,
          details: `${updated.email} -> ${updated.role} (active=${updated.isActive})`,
          ipAddress: req.ip,
        });

        res.json({ user: updated });
      } catch (error) {
        console.error('Update user role failed:', error);
        res.status(500).json({ error: 'Unable to update staff permissions.' });
      }
    }
  );

  // Secure Image Upload Endpoint (PNG, JPG, WEBP validated by magic bytes)
  app.post(
    '/api/admin/upload',
    requireAuth,
    requireStaff,
    async (req: AuthRequest, res) => {
      try {
        const schema = z.object({
          mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
          base64Data: z.string().min(10).max(3_800_000),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({
            error: 'Supported formats: PNG, JPEG, or WebP up to 2.5 MB.',
          });
        }

        const base64Clean = parsed.data.base64Data.replace(
          /^data:image\/[a-zA-Z+]+;base64,/,
          ''
        );
        const buf = Buffer.from(base64Clean, 'base64');
        if (buf.length > 2_600_000) {
          return res
            .status(400)
            .json({ error: 'Image size must be 2.5 MB or less.' });
        }

        // Verify magic bytes
        const isPng =
          buf[0] === 0x89 &&
          buf[1] === 0x50 &&
          buf[2] === 0x4e &&
          buf[3] === 0x47;
        const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
        const isWebp =
          buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
          buf.subarray(8, 12).toString('ascii') === 'WEBP';

        let ext = '';
        if (parsed.data.mimeType === 'image/png' && isPng) ext = '.png';
        else if (parsed.data.mimeType === 'image/jpeg' && isJpeg) ext = '.jpg';
        else if (parsed.data.mimeType === 'image/webp' && isWebp) ext = '.webp';
        else {
          return res
            .status(400)
            .json({ error: 'Uploaded file bytes do not match declared image type.' });
        }

        if (!fs.existsSync(UPLOADS_DIR)) {
          fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        }

        const safeFileName = `${crypto.randomUUID()}${ext}`;
        const destPath = path.resolve(UPLOADS_DIR, safeFileName);
        if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
          return res.status(400).json({ error: 'Invalid destination path.' });
        }

        fs.writeFileSync(destPath, buf);

        await writeAuditLog({
          actorUserId: req.dbUser?.id,
          actorEmail: req.dbUser?.email || 'unknown',
          action: 'UPLOAD_IMAGE',
          entityType: 'file',
          entityId: safeFileName,
          ipAddress: req.ip,
        });

        res.status(201).json({ url: `/uploads/${safeFileName}` });
      } catch (error) {
        console.error('Upload failed:', error);
        res.status(500).json({ error: 'Image upload failed.' });
      }
    }
  );

  // Vite / Static Frontend Serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(
      `Sahyaadri Multispeciality Hospital server listening on port ${port}`
    );
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer();
