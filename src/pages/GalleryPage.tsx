import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import type { GalleryImage } from '../types/hospital';

const GALLERY_CATEGORIES = [
  { id: 'all', label: 'All Photos' },
  { id: 'exterior', label: 'Hospital Exterior' },
  { id: 'reception', label: 'Reception' },
  { id: 'consultation', label: 'Consultation Rooms' },
  { id: 'departments', label: 'Departments' },
  { id: 'facilities', label: 'Facilities' },
  { id: 'infrastructure', label: 'Medical Infrastructure' },
];

export const GalleryPage: React.FC = () => {
  const { data, loading } = useHospital();
  const [category, setCategory] = useState('all');
  const [lightbox, setLightbox] = useState<GalleryImage | null>(null);

  const images = data?.galleryImages || [];

  const filtered = useMemo(() => {
    if (category === 'all') return images;
    return images.filter((img) => img.category === category);
  }, [images, category]);

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <p className="text-xs font-semibold text-[#13A89E]">
            Hospital Campus & Infrastructure
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#123B63] mt-1">
            Photo Gallery
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl">
            Approved hospital photographs and infrastructure visuals managed by
            Sahyaadri Multispeciality Hospital.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {GALLERY_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                category === cat.id
                  ? 'bg-[#123B63] text-white'
                  : 'bg-white border border-slate-200 text-[#263445] hover:border-[#13A89E]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-64 rounded-xl bg-white animate-pulse border border-slate-200"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
            <p className="text-sm font-semibold text-[#123B63]">
              No approved photographs in this category yet.
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Hospital administrators can upload approved photographs in the
              Admin Portal.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((img) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setLightbox(img)}
                className="group text-left bg-white rounded-xl border border-slate-200 overflow-hidden hover:border-[#13A89E] transition-colors"
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  <img
                    src={img.imageUrl}
                    alt={img.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>
                <div className="p-4">
                  <p className="text-xs font-medium text-[#13A89E] capitalize">
                    {img.category}
                  </p>
                  <h2 className="text-sm font-bold text-[#123B63] mt-0.5">
                    {img.title}
                  </h2>
                  {img.caption && (
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                      {img.caption}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
              <div>
                <p className="text-xs text-[#13A89E] capitalize">
                  {lightbox.category}
                </p>
                <h2 className="text-sm font-bold text-[#123B63]">
                  {lightbox.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Close photo"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={lightbox.imageUrl}
              alt={lightbox.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[70vh] object-contain bg-slate-950"
            />
            {lightbox.caption && (
              <p className="p-4 text-xs sm:text-sm text-slate-600 bg-white">
                {lightbox.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
