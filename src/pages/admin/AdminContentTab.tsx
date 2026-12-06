import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import type {
  AuditLogItem,
  EnquiryItem,
  FacilityItem,
  GalleryImage,
  InsuranceProvider,
  StaffUser,
  Testimonial,
} from '../../types/hospital';
import { AdminImageUpload } from '../../components/AdminImageUpload';
import { ConfirmModal } from '../../components/ConfirmModal';

interface PatientRow {
  id: number;
  fullName: string;
  mobile: string;
  email: string | null;
  ageOrDob: string;
  preferredLanguage: string | null;
  createdAt: string;
}

interface AdminContentTabProps {
  section: 'facilities_insurance' | 'gallery_testimonials' | 'enquiries_patients' | 'website_staff';
  facilities: FacilityItem[];
  insuranceProviders: InsuranceProvider[];
  galleryImages: GalleryImage[];
  testimonials: Testimonial[];
  enquiries: EnquiryItem[];
  patients: PatientRow[];
  settings: Record<string, string>;
  staffUsers: StaffUser[];
  auditLogs: AuditLogItem[];
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const AdminContentTab: React.FC<AdminContentTabProps> = ({
  section,
  facilities,
  insuranceProviders,
  galleryImages,
  testimonials,
  enquiries,
  patients,
  settings,
  staffUsers,
  auditLogs,
  isAdmin,
  onRefresh,
  onNotify,
}) => {
  const { getIdToken } = useHospital();
  const [busy, setBusy] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    action: () => Promise<void>;
  } | null>(null);

  // Forms
  const [facForm, setFacForm] = useState({
    name: '',
    category: 'Diagnostics',
    description: '',
    imageUrl: '',
    is24x7: false,
  });

  const [insForm, setInsForm] = useState({
    companyName: '',
    tpaName: '',
    cashlessAvailable: true,
    coverageDetails: '',
    requiredDocuments: '',
    contactInfo: '',
  });

  const [galForm, setGalForm] = useState({
    title: '',
    category: 'reception' as GalleryImage['category'],
    imageUrl: '',
    caption: '',
  });

  const [testForm, setTestForm] = useState({
    patientName: '',
    departmentName: '',
    quote: '',
    visitDate: '',
    isVerified: true,
    isPublished: true,
  });

  const [siteForm, setSiteForm] = useState<Record<string, string>>({
    hospital_name: settings.hospital_name || '',
    tagline: settings.tagline || '',
    hero_headline: settings.hero_headline || '',
    hero_subheadline: settings.hero_subheadline || '',
    phone: settings.phone || '',
    whatsapp_number: settings.whatsapp_number || '',
    email: settings.email || '',
    address: settings.address || '',
    operating_hours: settings.operating_hours || '',
    logo_url: settings.logo_url || '',
    about_overview: settings.about_overview || '',
    mission: settings.mission || '',
    vision: settings.vision || '',
  });

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = await getIdToken();
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || 'Operation failed.');
    return json;
  };

  return (
    <div className="space-y-8">
      {/* FACILITIES & INSURANCE */}
      {section === 'facilities_insurance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#123B63]">
              Verified Hospital Facilities
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  await authFetch('/api/admin/facilities', {
                    method: 'POST',
                    body: JSON.stringify({
                      ...facForm,
                      imageUrl: facForm.imageUrl || null,
                      isVerified: true,
                    }),
                  });
                  setFacForm({
                    name: '',
                    category: 'Diagnostics',
                    description: '',
                    imageUrl: '',
                    is24x7: false,
                  });
                  onNotify('Facility added.');
                  await onRefresh();
                } catch (err: any) {
                  onNotify(err?.message || 'Error adding facility.', true);
                } finally {
                  setBusy(false);
                }
              }}
              className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs"
            >
              <input
                required
                placeholder="Facility Name *"
                value={facForm.name}
                onChange={(e) =>
                  setFacForm((f) => ({ ...f, name: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <input
                required
                placeholder="Category (e.g., Critical Care, Diagnostics)"
                value={facForm.category}
                onChange={(e) =>
                  setFacForm((f) => ({ ...f, category: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <textarea
                required
                rows={2}
                placeholder="Description *"
                value={facForm.description}
                onChange={(e) =>
                  setFacForm((f) => ({ ...f, description: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <AdminImageUpload
                label="Facility Photo (Optional)"
                currentUrl={facForm.imageUrl}
                onUploaded={(url) =>
                  setFacForm((f) => ({ ...f, imageUrl: url }))
                }
              />
              <label className="flex items-center gap-2 font-semibold text-[#123B63]">
                <input
                  type="checkbox"
                  checked={facForm.is24x7}
                  onChange={(e) =>
                    setFacForm((f) => ({ ...f, is24x7: e.target.checked }))
                  }
                />
                <span>Open 24/7</span>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#123B63] text-white font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Facility</span>
              </button>
            </form>

            <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
              {facilities.map((fac) => (
                <div
                  key={fac.id}
                  className="p-3.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#123B63]">{fac.name}</p>
                    <p className="text-slate-500">
                      {fac.category}
                      {fac.is24x7 ? ' · 24/7' : ''}
                    </p>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          title: 'Delete Facility',
                          description: `Remove "${fac.name}" from verified facilities?`,
                          action: async () => {
                            await authFetch(`/api/admin/facilities/${fac.id}`, {
                              method: 'DELETE',
                            });
                            onNotify('Facility deleted.');
                            await onRefresh();
                          },
                        })
                      }
                      className="p-1.5 text-[#D93030] hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#123B63]">
              Empaneled Insurance & TPAs
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  await authFetch('/api/admin/insurance', {
                    method: 'POST',
                    body: JSON.stringify(insForm),
                  });
                  setInsForm({
                    companyName: '',
                    tpaName: '',
                    cashlessAvailable: true,
                    coverageDetails: '',
                    requiredDocuments: '',
                    contactInfo: '',
                  });
                  onNotify('Insurance provider added.');
                  await onRefresh();
                } catch (err: any) {
                  onNotify(err?.message || 'Error adding provider.', true);
                } finally {
                  setBusy(false);
                }
              }}
              className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs"
            >
              <input
                required
                placeholder="Insurance Company Name *"
                value={insForm.companyName}
                onChange={(e) =>
                  setInsForm((f) => ({ ...f, companyName: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <input
                placeholder="TPA Name (Optional)"
                value={insForm.tpaName}
                onChange={(e) =>
                  setInsForm((f) => ({ ...f, tpaName: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <textarea
                required
                rows={2}
                placeholder="Coverage Details *"
                value={insForm.coverageDetails}
                onChange={(e) =>
                  setInsForm((f) => ({ ...f, coverageDetails: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <textarea
                required
                rows={2}
                placeholder="Required Documents *"
                value={insForm.requiredDocuments}
                onChange={(e) =>
                  setInsForm((f) => ({
                    ...f,
                    requiredDocuments: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <input
                placeholder="Insurance Desk Contact Info (Optional)"
                value={insForm.contactInfo}
                onChange={(e) =>
                  setInsForm((f) => ({ ...f, contactInfo: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <label className="flex items-center gap-2 font-semibold text-[#123B63]">
                <input
                  type="checkbox"
                  checked={insForm.cashlessAvailable}
                  onChange={(e) =>
                    setInsForm((f) => ({
                      ...f,
                      cashlessAvailable: e.target.checked,
                    }))
                  }
                />
                <span>Cashless Facility Available</span>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#123B63] text-white font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Insurance Provider</span>
              </button>
            </form>

            <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
              {insuranceProviders.length === 0 ? (
                <p className="p-5 text-xs text-slate-500 text-center">
                  No empaneled insurance companies added yet.
                </p>
              ) : (
                insuranceProviders.map((ins) => (
                  <div
                    key={ins.id}
                    className="p-3.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#123B63]">
                        {ins.companyName}
                      </p>
                      <p className="text-slate-500">
                        {ins.tpaName || 'Direct'} ·{' '}
                        {ins.cashlessAvailable ? 'Cashless' : 'Reimbursement'}
                      </p>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: 'Delete Insurance Provider',
                            description: `Remove ${ins.companyName} from the insurance directory?`,
                            action: async () => {
                              await authFetch(
                                `/api/admin/insurance/${ins.id}`,
                                { method: 'DELETE' }
                              );
                              onNotify('Insurance provider removed.');
                              await onRefresh();
                            },
                          })
                        }
                        className="p-1.5 text-[#D93030] hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* GALLERY & TESTIMONIALS */}
      {section === 'gallery_testimonials' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#123B63]">
              Hospital Photo Gallery
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!galForm.imageUrl) {
                  onNotify('Please upload an image file first.', true);
                  return;
                }
                setBusy(true);
                try {
                  await authFetch('/api/admin/gallery', {
                    method: 'POST',
                    body: JSON.stringify({ ...galForm, isApproved: true }),
                  });
                  setGalForm({
                    title: '',
                    category: 'reception',
                    imageUrl: '',
                    caption: '',
                  });
                  onNotify('Gallery photograph added.');
                  await onRefresh();
                } catch (err: any) {
                  onNotify(err?.message || 'Error saving photo.', true);
                } finally {
                  setBusy(false);
                }
              }}
              className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs"
            >
              <input
                required
                placeholder="Photo Title *"
                value={galForm.title}
                onChange={(e) =>
                  setGalForm((f) => ({ ...f, title: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <select
                value={galForm.category}
                onChange={(e) =>
                  setGalForm((f) => ({
                    ...f,
                    category: e.target.value as any,
                  }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="exterior">Hospital Exterior</option>
                <option value="reception">Reception</option>
                <option value="consultation">Consultation Rooms</option>
                <option value="departments">Departments</option>
                <option value="facilities">Facilities</option>
                <option value="infrastructure">Medical Infrastructure</option>
              </select>
              <AdminImageUpload
                label="Upload Approved Photograph *"
                currentUrl={galForm.imageUrl}
                onUploaded={(url) =>
                  setGalForm((f) => ({ ...f, imageUrl: url }))
                }
              />
              <input
                placeholder="Caption (Optional)"
                value={galForm.caption}
                onChange={(e) =>
                  setGalForm((f) => ({ ...f, caption: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-[#123B63] text-white font-semibold"
              >
                Publish to Gallery
              </button>
            </form>

            <div className="grid grid-cols-2 gap-3">
              {galleryImages.map((img) => (
                <div
                  key={img.id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden"
                >
                  <img
                    src={img.imageUrl}
                    alt={img.title}
                    className="h-28 w-full object-cover"
                  />
                  <div className="p-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#123B63] truncate">
                        {img.title}
                      </p>
                      <p className="text-[11px] text-slate-500 capitalize">
                        {img.category}
                      </p>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: 'Delete Gallery Photo',
                            description: `Remove "${img.title}" from the gallery?`,
                            action: async () => {
                              await authFetch(`/api/admin/gallery/${img.id}`, {
                                method: 'DELETE',
                              });
                              onNotify('Photo removed.');
                              await onRefresh();
                            },
                          })
                        }
                        className="p-1 text-[#D93030]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#123B63]">
              Verified Patient Testimonials
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  await authFetch('/api/admin/testimonials', {
                    method: 'POST',
                    body: JSON.stringify(testForm),
                  });
                  setTestForm({
                    patientName: '',
                    departmentName: '',
                    quote: '',
                    visitDate: '',
                    isVerified: true,
                    isPublished: true,
                  });
                  onNotify('Verified testimonial saved.');
                  await onRefresh();
                } catch (err: any) {
                  onNotify(err?.message || 'Error saving testimonial.', true);
                } finally {
                  setBusy(false);
                }
              }}
              className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs"
            >
              <input
                required
                placeholder="Verified Patient Name *"
                value={testForm.patientName}
                onChange={(e) =>
                  setTestForm((f) => ({ ...f, patientName: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <input
                required
                placeholder="Department Visited *"
                value={testForm.departmentName}
                onChange={(e) =>
                  setTestForm((f) => ({ ...f, departmentName: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <textarea
                required
                rows={3}
                placeholder="Verified Patient Feedback Quote *"
                value={testForm.quote}
                onChange={(e) =>
                  setTestForm((f) => ({ ...f, quote: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-[#123B63] text-white font-semibold"
              >
                Add Verified Testimonial
              </button>
            </form>

            <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
              {testimonials.length === 0 ? (
                <p className="p-5 text-xs text-slate-500 text-center">
                  No testimonials added yet. Only verified testimonials appear
                  on the homepage.
                </p>
              ) : (
                testimonials.map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#123B63]">
                        {t.patientName} · {t.departmentName}
                      </p>
                      <p className="text-slate-600 mt-0.5">"{t.quote}"</p>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: 'Delete Testimonial',
                            description: `Delete testimonial from ${t.patientName}?`,
                            action: async () => {
                              await authFetch(
                                `/api/admin/testimonials/${t.id}`,
                                { method: 'DELETE' }
                              );
                              onNotify('Testimonial deleted.');
                              await onRefresh();
                            },
                          })
                        }
                        className="p-1 text-[#D93030]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ENQUIRIES & AUTHORIZED PATIENT DIRECTORY */}
      {section === 'enquiries_patients' && (
        <div className="space-y-8">
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#123B63]">
              Contact Enquiries ({enquiries.length})
            </h2>
            <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
              {enquiries.length === 0 ? (
                <p className="p-6 text-xs text-slate-500 text-center">
                  No contact enquiries submitted yet.
                </p>
              ) : (
                enquiries.map((enq) => (
                  <div key={enq.id} className="p-4 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-[#123B63]">
                        {enq.subject} — {enq.fullName} ({enq.phone})
                      </p>
                      <select
                        value={enq.status}
                        onChange={async (e) => {
                          await authFetch(`/api/admin/enquiries/${enq.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: e.target.value }),
                          });
                          onNotify('Enquiry status updated.');
                          await onRefresh();
                        }}
                        className="px-2.5 py-1 rounded border border-slate-300 bg-white font-semibold"
                      >
                        <option value="new">New</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>
                    <p className="text-slate-600">{enq.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#123B63]">
              Registered Appointment Patients (Authorized Staff View)
            </h2>
            <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2.5 px-4">Patient Name</th>
                    <th className="py-2.5 px-4">Mobile</th>
                    <th className="py-2.5 px-4">Age / DOB</th>
                    <th className="py-2.5 px-4">Language</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {patients.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 px-4 font-semibold text-[#123B63]">
                        {p.fullName}
                      </td>
                      <td className="py-2.5 px-4 tabular-nums">{p.mobile}</td>
                      <td className="py-2.5 px-4">{p.ageOrDob}</td>
                      <td className="py-2.5 px-4">
                        {p.preferredLanguage || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* WEBSITE SETTINGS, STAFF RBAC & AUDIT LOGS */}
      {section === 'website_staff' && (
        <div className="space-y-8">
          {isAdmin && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  await authFetch('/api/admin/settings', {
                    method: 'PUT',
                    body: JSON.stringify({ settings: siteForm }),
                  });
                  onNotify('Website settings saved and published.');
                  await onRefresh();
                } catch (err: any) {
                  onNotify(err?.message || 'Unable to save settings.', true);
                } finally {
                  setBusy(false);
                }
              }}
              className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 text-xs"
            >
              <h2 className="text-lg font-bold text-[#123B63]">
                Website Content, Branding & Official Logo
              </h2>

              <AdminImageUpload
                label="Upload Official Hospital Logo"
                currentUrl={siteForm.logo_url}
                onUploaded={(url) =>
                  setSiteForm((s) => ({ ...s, logo_url: url }))
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#123B63] mb-1">
                    Hospital Name
                  </label>
                  <input
                    value={siteForm.hospital_name}
                    onChange={(e) =>
                      setSiteForm((s) => ({
                        ...s,
                        hospital_name: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#123B63] mb-1">
                    Tagline
                  </label>
                  <input
                    value={siteForm.tagline}
                    onChange={(e) =>
                      setSiteForm((s) => ({ ...s, tagline: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#123B63] mb-1">
                    Hero Headline
                  </label>
                  <input
                    value={siteForm.hero_headline}
                    onChange={(e) =>
                      setSiteForm((s) => ({
                        ...s,
                        hero_headline: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#123B63] mb-1">
                    Phone Number
                  </label>
                  <input
                    value={siteForm.phone}
                    onChange={(e) =>
                      setSiteForm((s) => ({ ...s, phone: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  Hero Supporting Text
                </label>
                <textarea
                  rows={2}
                  value={siteForm.hero_subheadline}
                  onChange={(e) =>
                    setSiteForm((s) => ({
                      ...s,
                      hero_subheadline: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#123B63] mb-1">
                  About Overview
                </label>
                <textarea
                  rows={2}
                  value={siteForm.about_overview}
                  onChange={(e) =>
                    setSiteForm((s) => ({
                      ...s,
                      about_overview: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2.5 rounded-lg bg-[#123B63] text-white font-semibold"
              >
                {busy ? 'Saving...' : 'Save Website Settings'}
              </button>
            </form>
          )}

          {isAdmin && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#123B63]">
                Staff Access & Role Management
              </h2>
              <div className="divide-y divide-slate-100 text-xs">
                {staffUsers.map((u) => (
                  <div
                    key={u.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-[#123B63]">{u.fullName}</p>
                      <p className="text-slate-500">{u.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={u.role}
                        onChange={async (e) => {
                          await authFetch(`/api/admin/users/${u.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({
                              role: e.target.value,
                              isActive: u.isActive,
                            }),
                          });
                          onNotify('Staff role updated.');
                          await onRefresh();
                        }}
                        className="px-2.5 py-1.5 rounded border border-slate-300 bg-white font-semibold"
                      >
                        <option value="pending">Pending Approval</option>
                        <option value="staff">Staff</option>
                        <option value="admin">Admin</option>
                        <option value="super_admin">Super Admin</option>
                      </select>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/users/${u.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({
                              role: u.role,
                              isActive: !u.isActive,
                            }),
                          });
                          onNotify('Staff account status updated.');
                          await onRefresh();
                        }}
                        className={`px-2.5 py-1.5 rounded border font-semibold ${
                          u.isActive
                            ? 'border-emerald-200 text-emerald-700 bg-emerald-50'
                            : 'border-red-200 text-[#D93030] bg-red-50'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Disabled'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isAdmin && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
              <h2 className="text-lg font-bold text-[#123B63]">
                Administrative Audit Log
              </h2>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="py-2.5 flex items-start justify-between gap-4"
                  >
                    <div>
                      <p className="font-mono font-semibold text-[#123B63]">
                        {log.action} · {log.entityType} #{log.entityId}
                      </p>
                      <p className="text-slate-500">
                        By {log.actorEmail}
                        {log.details ? ` — ${log.details}` : ''}
                      </p>
                    </div>
                    <span className="text-slate-400 tabular-nums shrink-0">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        loading={busy}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setBusy(true);
          try {
            await confirmState.action();
            setConfirmState(null);
          } catch (err: any) {
            onNotify(err?.message || 'Action failed.', true);
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
};
