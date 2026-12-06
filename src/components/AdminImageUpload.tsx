import React, { useState } from 'react';
import { Upload } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';

interface AdminImageUploadProps {
  label?: string;
  currentUrl?: string | null;
  onUploaded: (url: string) => void;
}

export const AdminImageUpload: React.FC<AdminImageUploadProps> = ({
  label = 'Upload Image (PNG, JPG, WebP up to 2.5 MB)',
  currentUrl,
  onUploaded,
}) => {
  const { getIdToken } = useHospital();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Only PNG, JPEG, or WebP images are supported.');
      return;
    }
    if (file.size > 2_500_000) {
      setError('Image must be 2.5 MB or smaller.');
      return;
    }

    setUploading(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      const token = await getIdToken();
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mimeType: file.type,
          base64Data,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Upload failed.');
      }
      onUploaded(json.url);
    } catch (err: any) {
      setError(err?.message || 'Unable to upload image.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-[#123B63]">
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#123B63] cursor-pointer">
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{uploading ? 'Uploading...' : 'Choose File'}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFile}
            disabled={uploading}
            className="sr-only"
          />
        </label>
        {currentUrl && (
          <img
            src={currentUrl}
            alt="Uploaded preview"
            referrerPolicy="no-referrer"
            className="h-10 w-10 rounded-lg object-cover border border-slate-200 bg-white"
          />
        )}
      </div>
      {error && <p className="text-xs text-[#D93030]">{error}</p>}
    </div>
  );
};
