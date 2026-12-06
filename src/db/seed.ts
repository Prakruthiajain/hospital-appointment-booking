import { and, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  appointments,
  departments,
  doctorSchedules,
  doctors,
  galleryImages,
  hospitalFacilities,
  services,
  websiteSettings,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

const INITIAL_SETTINGS: Array<{ key: string; value: string }> = [
  { key: 'hospital_name', value: 'Sahyaadri Multispeciality Hospital' },
  { key: 'tagline', value: 'Advanced Healthcare. Compassionate Care.' },
  { key: 'hero_headline', value: 'Your Health. Our Priority.' },
  {
    key: 'hero_subheadline',
    value:
      '24-hour multispeciality medical, surgical, and emergency care on Race Course Road, Hassan. Explore departments, review specialist consultation timings, and request appointments online.',
  },
  {
    key: 'address',
    value:
      'Race Course Road, Sandal Kote, Rangoli Halla, Hassan, Karnataka 573201, India',
  },
  { key: 'phone', value: '+91 81722 65033' },
  { key: 'whatsapp_number', value: '918172265033' },
  { key: 'email', value: 'reception@sahyaadrihospital.in' },
  {
    key: 'operating_hours',
    value:
      'Open 24 Hours (Emergency & Trauma Care 24/7; individual doctor OPD consultation timings apply)',
  },
  { key: 'logo_url', value: '' },
  {
    key: 'emergency_notice',
    value:
      'For medical emergencies, do not wait for an online appointment. Contact the hospital or visit the emergency department immediately.',
  },
  {
    key: 'about_overview',
    value:
      'Sahyaadri Multispeciality Hospital serves patients across Hassan and neighbouring districts with coordinated outpatient, inpatient, surgical, diagnostic, and 24-hour emergency care under one roof on Race Course Road.',
  },
  {
    key: 'mission',
    value:
      'To deliver ethical, evidence-based multispeciality healthcare that is accessible, transparent, and attentive to every patient and family.',
  },
  {
    key: 'vision',
    value:
      'To be Hassan’s trusted clinical centre for safe medical and surgical care, supported by modern diagnostics and responsive round-the-clock emergency services.',
  },
  {
    key: 'care_approach',
    value:
      'Every consultation begins with clear communication, thorough clinical evaluation, and coordinated specialist referrals when multidisciplinary care is needed.',
  },
];

const INITIAL_DEPARTMENTS = [
  {
    name: 'General Medicine',
    slug: 'general-medicine',
    iconName: 'Stethoscope',
    description:
      'Comprehensive evaluation and management of acute illnesses, fever, chronic lifestyle conditions, and preventive adult healthcare.',
  },
  {
    name: 'General Surgery',
    slug: 'general-surgery',
    iconName: 'Scissors',
    description:
      'Elective and emergency surgical procedures performed with structured pre-operative evaluation and post-operative recovery care.',
  },
  {
    name: 'Obstetrics and Gynaecology',
    slug: 'obstetrics-and-gynaecology',
    iconName: 'Baby',
    description:
      'Antenatal care, maternity support, menstrual health, and gynaecological consultations tailored to women across all stages of life.',
  },
  {
    name: 'Nephrology and Kidney Care',
    slug: 'nephrology-and-kidney-care',
    iconName: 'Droplets',
    description:
      'Diagnosis and ongoing medical management of acute and chronic kidney conditions, hypertension-related renal care, and electrolyte disorders.',
  },
  {
    name: 'Dialysis',
    slug: 'dialysis',
    iconName: 'Activity',
    description:
      'Monitored haemodialysis unit providing scheduled renal replacement sessions under clinical supervision.',
  },
  {
    name: 'Neurology',
    slug: 'neurology',
    iconName: 'Brain',
    description:
      'Clinical evaluation for headaches, stroke follow-up, seizure disorders, neuropathies, and movement conditions.',
  },
  {
    name: 'Neurosurgery',
    slug: 'neurosurgery',
    iconName: 'Cpu',
    description:
      'Specialist neurosurgical consultations for cranial, spinal, and trauma-related neurological conditions.',
  },
  {
    name: 'Urology',
    slug: 'urology',
    iconName: 'ShieldPlus',
    description:
      'Evaluation and treatment of urinary tract conditions, kidney stones, prostate health, and urological surgery.',
  },
  {
    name: 'Orthopaedics',
    slug: 'orthopaedics',
    iconName: 'Bone',
    description:
      'Care for fractures, joint pain, spine problems, sports injuries, and musculoskeletal rehabilitation.',
  },
  {
    name: 'Paediatrics',
    slug: 'paediatrics',
    iconName: 'HeartHandshake',
    description:
      'Child health consultations, growth monitoring, childhood illness management, and routine paediatric guidance.',
  },
  {
    name: 'Cardiology',
    slug: 'cardiology',
    iconName: 'HeartPulse',
    description:
      'Cardiovascular risk assessment, hypertension management, ECG/echo evaluation, and cardiac follow-up care.',
  },
  {
    name: 'Emergency and Trauma Care',
    slug: 'emergency-and-trauma-care',
    iconName: 'Ambulance',
    description:
      '24-hour rapid triage, acute medical stabilization, accident trauma response, and critical care coordination.',
  },
  {
    name: 'ENT',
    slug: 'ent',
    iconName: 'Ear',
    description:
      'Specialist diagnosis and treatment for ear, nose, throat, sinus, hearing, and voice conditions.',
  },
  {
    name: 'Dermatology',
    slug: 'dermatology',
    iconName: 'Sparkles',
    description:
      'Clinical dermatology consultations for skin infections, allergies, eczema, hair, and nail conditions.',
  },
  {
    name: 'Diabetes and Endocrinology',
    slug: 'diabetes-and-endocrinology',
    iconName: 'TestTube2',
    description:
      'Structured blood sugar management, thyroid care, and hormonal disorder consultations.',
  },
  {
    name: 'Respiratory Medicine',
    slug: 'respiratory-medicine',
    iconName: 'Wind',
    description:
      'Evaluation and care for asthma, COPD, respiratory infections, sleep-related breathing concerns, and lung health.',
  },
  {
    name: 'Gastroenterology',
    slug: 'gastroenterology',
    iconName: 'Microscope',
    description:
      'Digestive, liver, and gastrointestinal disorder consultations with coordinated diagnostic support.',
  },
  {
    name: 'Ophthalmology',
    slug: 'ophthalmology',
    iconName: 'Eye',
    description:
      'Comprehensive eye examinations, vision screening, and management of common ocular conditions.',
  },
];

const INITIAL_FACILITIES = [
  {
    name: '24/7 Emergency & Trauma Care',
    slug: 'emergency-care',
    category: 'Emergency',
    iconName: 'Ambulance',
    description:
      'Round-the-clock emergency reception, acute triage, stabilization bays, and immediate trauma assessment.',
    imageUrl: '/src/assets/images/hospital_reception_atrium_1796487472808.jpg',
    is24x7: true,
    displayOrder: 1,
  },
  {
    name: 'Intensive Care Unit (ICU)',
    slug: 'icu',
    category: 'Critical Care',
    iconName: 'HeartPulse',
    description:
      'Continuous bedside physiological monitoring and multidisciplinary critical care support for high-acuity patients.',
    imageUrl: '/src/assets/images/hospital_icu_suite_1796487471540.jpg',
    is24x7: true,
    displayOrder: 2,
  },
  {
    name: 'Operation Theatres',
    slug: 'operation-theatres',
    category: 'Surgical',
    iconName: 'ShieldCheck',
    description:
      'Dedicated surgical suites equipped for sterile general and speciality procedures with anaesthesia monitoring.',
    imageUrl: '/src/assets/images/hospital_operation_theatre_1796487472155.jpg',
    is24x7: true,
    displayOrder: 3,
  },
  {
    name: 'Inpatient Wards & Patient Rooms',
    slug: 'patient-rooms',
    category: 'Inpatient',
    iconName: 'BedDouble',
    description:
      'Clean, quiet inpatient recovery rooms and supervised nursing wards designed for patient comfort and family visits.',
    imageUrl: null,
    is24x7: true,
    displayOrder: 4,
  },
  {
    name: 'Diagnostic Facilities',
    slug: 'diagnostic-facilities',
    category: 'Diagnostics',
    iconName: 'ScanLine',
    description:
      'On-site imaging and non-invasive cardiac/clinical diagnostic services supporting timely outpatient and inpatient decisions.',
    imageUrl: null,
    is24x7: false,
    displayOrder: 5,
  },
  {
    name: 'Clinical Laboratory',
    slug: 'laboratory',
    category: 'Laboratory',
    iconName: 'FlaskConical',
    description:
      'Pathology, haematology, and biochemistry testing supporting accurate diagnosis and pre-operative evaluation.',
    imageUrl: null,
    is24x7: true,
    displayOrder: 6,
  },
  {
    name: 'In-House Pharmacy',
    slug: 'pharmacy',
    category: 'Pharmacy',
    iconName: 'Pill',
    description:
      'Hospital pharmacy dispensing prescribed outpatient, surgical, and emergency medications.',
    imageUrl: null,
    is24x7: true,
    displayOrder: 7,
  },
  {
    name: 'Ambulance Services',
    slug: 'ambulance-services',
    category: 'Emergency',
    iconName: 'Siren',
    description:
      'Patient transport and emergency ambulance coordination reachable directly through the hospital helpline.',
    imageUrl: null,
    is24x7: true,
    displayOrder: 8,
  },
];

async function runSeed() {
  try {
    // 1. Settings
    const existingSettings = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(websiteSettings);

    if ((existingSettings[0]?.count ?? 0) === 0) {
      for (const item of INITIAL_SETTINGS) {
        await db
          .insert(websiteSettings)
          .values({ settingKey: item.key, settingValue: item.value })
          .onConflictDoNothing();
      }
    }

    // 2. Departments (18 configured departments)
    const existingDepts = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(departments);

    if ((existingDepts[0]?.count ?? 0) === 0) {
      for (let i = 0; i < INITIAL_DEPARTMENTS.length; i++) {
        const d = INITIAL_DEPARTMENTS[i];
        await db
          .insert(departments)
          .values({
            name: d.name,
            slug: d.slug,
            description: d.description,
            iconName: d.iconName,
            isConfirmed: true,
            isActive: true,
            displayOrder: i + 1,
          })
          .onConflictDoNothing();
      }
    }

    // 3. Verified Sahyaadri Multispeciality Hospital specialist profiles
    const seedFlagRows = await db
      .select()
      .from(websiteSettings)
      .where(
        sql`${websiteSettings.settingKey} IN ('samples_cleared', 'sample_doctors_all_depts_v1', 'verified_sahyaadri_doctors_v1')`
      );
    const flagMap = new Map(
      seedFlagRows.map((r) => [r.settingKey, r.settingValue])
    );

    if (flagMap.get('verified_sahyaadri_doctors_v1') !== 'true') {
      const [allDepts, existingDocRows] = await Promise.all([
        db.select().from(departments).where(eq(departments.isActive, true)),
        db.select().from(doctors),
      ]);

      const deptBySlug = new Map(allDepts.map((d) => [d.slug, d.id]));
      const existingByName = new Set(
        existingDocRows.map((d) => d.fullName.trim().toLowerCase())
      );

      const verifiedDoctors = [
        {
          fullName: 'Dr. Habeeb Ur Rahaman',
          qualifications: 'MBBS, MD, Diploma in Diabetes',
          specialization: 'Consultant Physician & Diabetologist',
          deptSlug: 'general-medicine',
          biography:
            'Consultant Physician & Diabetologist at Sahyaadri Multispeciality Hospital, Hassan, managing adult medical illnesses and diabetes care.',
        },
        {
          fullName: 'Dr. Pradeep Y.M.',
          qualifications: 'MBBS, MS',
          specialization: 'Consultant Laparoscopic & General Surgeon',
          deptSlug: 'general-surgery',
          biography:
            'Consultant Laparoscopic & General Surgeon handling general surgical consultations, laparoscopic procedures, and surgical evaluations.',
        },
        {
          fullName: 'Dr. Bharathi Rajashekar',
          qualifications: 'MBBS, DGO, MD',
          specialization: 'Consultant Obstetrics & Gynaecologist',
          deptSlug: 'obstetrics-and-gynaecology',
          biography:
            'Consultant Obstetrics & Gynaecologist providing maternity, antenatal, and women’s healthcare consultations.',
        },
        {
          fullName: 'Dr. Pratheeksha Vijay',
          qualifications: 'MBBS, MS (OBG)',
          specialization: 'Consultant Obstetrics & Gynaecologist',
          deptSlug: 'obstetrics-and-gynaecology',
          biography:
            'Consultant Obstetrics & Gynaecologist caring for obstetrics, antenatal follow-ups, and gynaecological consultations.',
        },
        {
          fullName: 'Dr. Pavan M.',
          qualifications: 'MBBS, MD, DNB',
          specialization: 'Consultant Nephrologist & Transplant Physician',
          deptSlug: 'nephrology-and-kidney-care',
          biography:
            'Consultant Nephrologist & Transplant Physician managing kidney disorders, hypertension-related renal care, and dialysis guidance.',
        },
        {
          fullName: 'Dr. Sachin',
          qualifications: 'Consultant Urologist & Andrologist',
          specialization: 'Urology & Andrology',
          deptSlug: 'urology',
          biography:
            'Consultant Urologist & Andrologist at Sahyaadri Multispeciality Hospital, Hassan. Specific consultation timings may be updated in the Admin Portal.',
        },
        {
          fullName: 'Dr. Sandesh M.B.',
          qualifications: 'MBBS, MS (Orthopaedics)',
          specialization: 'Consultant Orthopaedic Surgeon',
          deptSlug: 'orthopaedics',
          biography:
            'Consultant Orthopaedic Surgeon, Joint Replacement & Spine Specialist managing bone, joint, fracture, and spine care.',
        },
      ];

      const replacedDeptIds = new Set<number>();

      for (const spec of verifiedDoctors) {
        const deptId = deptBySlug.get(spec.deptSlug);
        if (!deptId) continue;
        replacedDeptIds.add(deptId);

        if (existingByName.has(spec.fullName.toLowerCase())) continue;

        const [doc] = await db
          .insert(doctors)
          .values({
            fullName: spec.fullName,
            qualifications: spec.qualifications,
            specialization: spec.specialization,
            departmentId: deptId,
            experienceYears: null,
            consultationFee: null,
            languagesSpoken: 'English, Kannada, Hindi',
            biography: spec.biography,
            isVerified: true,
            isSample: false,
            isActive: true,
          })
          .returning();

        for (let day = 1; day <= 6; day++) {
          await db.insert(doctorSchedules).values({
            doctorId: doc.id,
            dayOfWeek: day,
            startTime: '09:30',
            endTime: '18:00',
            breakStart: '13:00',
            breakEnd: '15:30',
            slotDurationMinutes: 15,
            isActive: true,
          });
        }
      }

      // Safely retire placeholder sample schedules in departments that now have verified doctors
      for (const deptId of replacedDeptIds) {
        const sampleRows = await db
          .select({ id: doctors.id })
          .from(doctors)
          .where(and(eq(doctors.departmentId, deptId), eq(doctors.isSample, true)));

        for (const s of sampleRows) {
          const linkedAppts = await db
            .select({ id: appointments.id })
            .from(appointments)
            .where(eq(appointments.doctorId, s.id))
            .limit(1);

          if (linkedAppts.length === 0) {
            await db.delete(doctors).where(eq(doctors.id, s.id));
          } else {
            await db
              .update(doctors)
              .set({ isActive: false, updatedAt: new Date() })
              .where(eq(doctors.id, s.id));
          }
        }
      }

      await db
        .insert(websiteSettings)
        .values({
          settingKey: 'verified_sahyaadri_doctors_v1',
          settingValue: 'true',
        })
        .onConflictDoUpdate({
          target: websiteSettings.settingKey,
          set: { settingValue: 'true', updatedAt: new Date() },
        });
    }

    // 4. Clearly labelled sample OPD schedules for remaining departments without doctors
    // Respect admin choice if sample profiles were explicitly cleared.
    if (
      flagMap.get('samples_cleared') !== 'true' &&
      flagMap.get('sample_doctors_all_depts_v1') !== 'true'
    ) {
      const [allDepts, existingDocRows] = await Promise.all([
        db
          .select()
          .from(departments)
          .where(eq(departments.isActive, true)),
        db
          .select({ departmentId: doctors.departmentId })
          .from(doctors)
          .where(eq(doctors.isActive, true)),
      ]);

      const deptsWithDoctor = new Set(existingDocRows.map((d) => d.departmentId));

      for (const dept of allDepts) {
        if (deptsWithDoctor.has(dept.id)) continue;

        const isSurgery = dept.slug === 'general-surgery';
        const [doc] = await db
          .insert(doctors)
          .values({
            fullName: `${dept.name} OPD (Sample Schedule)`,
            qualifications: 'Sample Preview — Configure verified doctor in Admin',
            specialization: dept.name,
            departmentId: dept.id,
            experienceYears: null,
            consultationFee: null,
            languagesSpoken: 'English, Kannada, Hindi',
            biography: isSurgery
              ? 'Clearly labelled sample surgical consultation schedule for development preview, including surgical evaluation for procedures such as Gynecomastia Reduction. Replace with verified surgeon credentials in Admin.'
              : `Clearly labelled sample consultation schedule for ${dept.name}. Replace with verified specialist credentials in the Admin Dashboard.`,
            isVerified: false,
            isSample: true,
            isActive: true,
          })
          .returning();

        // Mon-Sat (1..6) morning + evening OPD schedule
        for (let day = 1; day <= 6; day++) {
          await db.insert(doctorSchedules).values({
            doctorId: doc.id,
            dayOfWeek: day,
            startTime: '09:30',
            endTime: '18:00',
            breakStart: '13:00',
            breakEnd: '15:30',
            slotDurationMinutes: 15,
            isActive: true,
          });
        }
      }

      await db
        .insert(websiteSettings)
        .values({
          settingKey: 'sample_doctors_all_depts_v1',
          settingValue: 'true',
        })
        .onConflictDoUpdate({
          target: websiteSettings.settingKey,
          set: { settingValue: 'true', updatedAt: new Date() },
        });
    }

    // 4. Services (including Gynecomastia Reduction under Surgery)
    const existingServices = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(services);

    if ((existingServices[0]?.count ?? 0) === 0) {
      const allDepts = await db.select().from(departments);
      const findDept = (slug: string) =>
        allDepts.find((d) => d.slug === slug)?.id ?? null;

      const initialServices = [
        {
          name: 'Gynecomastia Reduction',
          slug: 'gynecomastia-reduction',
          category: 'surgical',
          description:
            'Surgical consultation and evaluation for gynecomastia reduction. Procedure suitability, clinical plan, and fees are determined strictly after in-person specialist consultation and doctor approval.',
          departmentId: findDept('general-surgery'),
          requiresConsultation: true,
          requiresDoctorApproval: true,
          isBookable: true,
        },
        {
          name: 'Outpatient Specialist Consultation',
          slug: 'outpatient-specialist-consultation',
          category: 'medical',
          description:
            'In-person clinical examination, symptom review, and treatment planning with an assigned hospital specialist.',
          departmentId: findDept('general-medicine'),
          requiresConsultation: true,
          requiresDoctorApproval: false,
          isBookable: true,
        },
        {
          name: 'Diagnostic Imaging & ECG Evaluation',
          slug: 'diagnostic-imaging-ecg',
          category: 'diagnostic',
          description:
            'Clinician-ordered diagnostic imaging and baseline cardiac screening conducted by the hospital diagnostics unit.',
          departmentId: findDept('cardiology'),
          requiresConsultation: false,
          requiresDoctorApproval: false,
          isBookable: false,
        },
        {
          name: 'Pathology & Clinical Biochemistry',
          slug: 'pathology-clinical-biochemistry',
          category: 'laboratory',
          description:
            'Blood panels, metabolic profiles, renal/liver function tests, and routine diagnostic laboratory investigations.',
          departmentId: findDept('general-medicine'),
          requiresConsultation: false,
          requiresDoctorApproval: false,
          isBookable: false,
        },
        {
          name: 'Supervised Haemodialysis Therapy',
          slug: 'supervised-haemodialysis-therapy',
          category: 'therapy',
          description:
            'Scheduled renal replacement therapy sessions coordinated by the Nephrology and Dialysis clinical team.',
          departmentId: findDept('dialysis'),
          requiresConsultation: true,
          requiresDoctorApproval: true,
          isBookable: true,
        },
        {
          name: '24/7 Emergency & Trauma Stabilization',
          slug: 'emergency-trauma-stabilization',
          category: 'facility',
          description:
            'Immediate clinical triage and acute stabilization. Walk in directly or call +91 81722 65033 for urgent medical emergencies.',
          departmentId: findDept('emergency-and-trauma-care'),
          requiresConsultation: false,
          requiresDoctorApproval: false,
          isBookable: false,
        },
        {
          name: 'Insurance & TPA Desk Assistance',
          slug: 'insurance-tpa-desk-assistance',
          category: 'insurance',
          description:
            'Verification of empaneled health insurance policies, required documentation, and pre-authorization support at hospital reception.',
          departmentId: null,
          requiresConsultation: false,
          requiresDoctorApproval: false,
          isBookable: false,
        },
      ];

      for (const s of initialServices) {
        await db.insert(services).values(s).onConflictDoNothing();
      }
    }

    // 5. Hospital Facilities
    const existingFacilities = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(hospitalFacilities);

    if ((existingFacilities[0]?.count ?? 0) === 0) {
      for (const f of INITIAL_FACILITIES) {
        await db
          .insert(hospitalFacilities)
          .values({
            ...f,
            isVerified: true,
          })
          .onConflictDoNothing();
      }
    }

    // 6. Gallery Images (transparently labelled architectural/facility concept visuals)
    const existingGallery = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(galleryImages);

    if ((existingGallery[0]?.count ?? 0) === 0) {
      await db.insert(galleryImages).values([
        {
          title: 'Hospital Reception & Outpatient Atrium (Concept Visual)',
          category: 'reception',
          imageUrl:
            '/src/assets/images/hospital_reception_atrium_1796487472808.jpg',
          caption:
            'Development preview visual — hospital administrators can replace this with verified photographs of the Hassan campus reception.',
          isApproved: true,
          displayOrder: 1,
        },
        {
          title: 'Intensive Care Unit Suite (Concept Visual)',
          category: 'facilities',
          imageUrl: '/src/assets/images/hospital_icu_suite_1796487471540.jpg',
          caption:
            'Development preview visual — upload verified ICU photographs in the Admin Dashboard.',
          isApproved: true,
          displayOrder: 2,
        },
        {
          title: 'Modular Operation Theatre (Concept Visual)',
          category: 'infrastructure',
          imageUrl:
            '/src/assets/images/hospital_operation_theatre_1796487472155.jpg',
          caption:
            'Development preview visual — upload verified surgical suite photographs in the Admin Dashboard.',
          isApproved: true,
          displayOrder: 3,
        },
      ]);
    }
  } catch (error) {
    console.error('Database seeding failed:', error);
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}
