import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

export interface SupabaseAppointmentRecord {
  reference_number: string;
  department_name: string;
  doctor_name: string;
  service_name: string | null;
  appointment_type: 'new' | 'followup';
  appointment_date: string;
  slot_time: string;
  duration_minutes: number;
  status: string;
  patient_name: string;
  patient_mobile: string;
  patient_email: string | null;
  patient_age_or_dob: string;
  preferred_language: string | null;
  reason: string | null;
  consent_given: boolean;
}

export interface SupabaseStatusInfo {
  configured: boolean;
  usingSecretKey: boolean;
  tableReady: boolean;
  message: string;
}

let cachedClient: { url: string; key: string; client: SupabaseClient } | null =
  null;

function readFallbackConfig(): { url: string; publishableKey: string } | null {
  try {
    const configPath = path.resolve(process.cwd(), 'supabase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const projectUrl = typeof raw?.projectUrl === 'string' ? raw.projectUrl.trim() : '';
    const publishableKey =
      typeof raw?.publishableKey === 'string' ? raw.publishableKey.trim() : '';
    if (!projectUrl || !publishableKey) return null;
    const parsed = new URL(projectUrl);
    if (parsed.protocol !== 'https:') return null;
    return { url: parsed.origin, publishableKey };
  } catch {
    return null;
  }
}

function resolveSupabaseConfig(): {
  url: string;
  key: string;
  usingSecretKey: boolean;
} | null {
  const rawProjectId = (process.env.SUPABASE_PROJECT_ID || '').trim();
  const rawUrl = (process.env.SUPABASE_URL || '').trim();
  const fallback = readFallbackConfig();

  let url = '';
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:') {
        url = parsed.origin;
      }
    } catch {
      url = '';
    }
  } else if (rawProjectId && /^[a-z0-9-]+$/.test(rawProjectId)) {
    url = `https://${rawProjectId}.supabase.co`;
  } else if (fallback?.url) {
    url = fallback.url;
  }

  const secretKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ''
  ).trim();
  const publicKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISH_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_KEY ||
    fallback?.publishableKey ||
    ''
  ).trim();

  const key = secretKey || publicKey;
  if (!url || !key) {
    return null;
  }

  const usingSecretKey = Boolean(secretKey) || key.startsWith('sb_secret_');
  return { url, key, usingSecretKey };
}

function getSupabaseClient(): {
  client: SupabaseClient;
  usingSecretKey: boolean;
} | null {
  const config = resolveSupabaseConfig();
  if (!config) return null;

  if (
    !cachedClient ||
    cachedClient.url !== config.url ||
    cachedClient.key !== config.key
  ) {
    cachedClient = {
      url: config.url,
      key: config.key,
      client: createClient(config.url, config.key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }),
    };
  }

  return {
    client: cachedClient.client,
    usingSecretKey: config.usingSecretKey,
  };
}

export function isSupabaseConfigured(): boolean {
  return resolveSupabaseConfig() !== null;
}

export async function syncAppointmentToSupabase(
  record: SupabaseAppointmentRecord
): Promise<{ synced: boolean; reason?: string }> {
  const ctx = getSupabaseClient();
  if (!ctx) {
    return { synced: false, reason: 'Supabase environment variables not set.' };
  }

  try {
    if (ctx.usingSecretKey) {
      const { error } = await ctx.client
        .from('appointments')
        .upsert(record, { onConflict: 'reference_number' });
      if (error) {
        console.error('Supabase appointment upsert failed:', error.code, error.message);
        return { synced: false, reason: error.message };
      }
      return { synced: true };
    }

    // With a publishable/anon key, perform a plain INSERT so strict INSERT-only
    // RLS policies work without exposing patient PII to public SELECT queries.
    const { error } = await ctx.client.from('appointments').insert(record);
    if (error) {
      if (error.code === '23505') {
        return { synced: true };
      }
      console.error('Supabase appointment insert failed:', error.code, error.message);
      return { synced: false, reason: error.message };
    }
    return { synced: true };
  } catch (err: any) {
    console.error('Supabase sync error:', err?.message || err);
    return { synced: false, reason: 'Network error syncing to Supabase.' };
  }
}

export async function syncAppointmentStatusToSupabase(
  referenceNumber: string,
  patch: {
    department_name?: string;
    doctor_name?: string;
    appointment_type?: string;
    status?: string;
    appointment_date?: string;
    slot_time?: string;
    patient_name?: string;
    patient_mobile?: string;
    patient_email?: string | null;
    patient_age_or_dob?: string;
    preferred_language?: string | null;
    reason?: string | null;
    admin_notes?: string | null;
    patient_action_request?: string | null;
    patient_action_note?: string | null;
  }
): Promise<void> {
  const ctx = getSupabaseClient();
  if (!ctx || !ctx.usingSecretKey) {
    return;
  }

  try {
    const { error } = await ctx.client
      .from('appointments')
      .update({
        ...patch,
        updated_at: new Date().toISOString(),
      })
      .eq('reference_number', referenceNumber);

    if (error) {
      console.error('Supabase status update failed:', error.code, error.message);
    }
  } catch (err: any) {
    console.error('Supabase status update error:', err?.message || err);
  }
}

export async function checkSupabaseStatus(): Promise<SupabaseStatusInfo> {
  const ctx = getSupabaseClient();
  if (!ctx) {
    return {
      configured: false,
      usingSecretKey: false,
      tableReady: false,
      message:
        'Set SUPABASE_URL (or SUPABASE_PROJECT_ID) and SUPABASE_SERVICE_ROLE_KEY in Settings -> Secrets.',
    };
  }

  try {
    const { error } = await ctx.client
      .from('appointments')
      .select('id', { count: 'exact', head: true });

    if (error) {
      const code = error.code || '';
      if (code === 'PGRST205' || code === '42P01') {
        return {
          configured: true,
          usingSecretKey: ctx.usingSecretKey,
          tableReady: false,
          message:
            'Connected to Supabase project, but table public.appointments does not exist yet. Run supabase-schema.sql in your Supabase SQL Editor.',
        };
      }
      if (!ctx.usingSecretKey && (code === '42501' || error.message.toLowerCase().includes('permission'))) {
        return {
          configured: true,
          usingSecretKey: false,
          tableReady: true,
          message:
            'Publishable key active (read access blocked by RLS as expected). Add SUPABASE_SERVICE_ROLE_KEY to enable two-way status updates.',
        };
      }
      return {
        configured: true,
        usingSecretKey: ctx.usingSecretKey,
        tableReady: false,
        message: `Supabase check returned: ${error.message}`,
      };
    }

    return {
      configured: true,
      usingSecretKey: ctx.usingSecretKey,
      tableReady: true,
      message: ctx.usingSecretKey
        ? 'Connected with server secret key. New appointments and status updates sync automatically to public.appointments.'
        : 'Connected with publishable key. New appointments sync to public.appointments.',
    };
  } catch (err: any) {
    return {
      configured: true,
      usingSecretKey: ctx.usingSecretKey,
      tableReady: false,
      message: err?.message || 'Unable to reach Supabase.',
    };
  }
}
