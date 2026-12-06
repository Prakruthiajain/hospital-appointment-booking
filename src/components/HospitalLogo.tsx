import React from 'react';

interface HospitalLogoProps {
  logoUrl?: string;
  hospitalName?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const HospitalLogo: React.FC<HospitalLogoProps> = ({
  logoUrl,
  hospitalName = 'Sahyaadri Multispeciality Hospital',
  size = 'md',
}) => {
  const dim =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${hospitalName} Official Logo`}
        referrerPolicy="no-referrer"
        className={`${dim} rounded-lg object-contain bg-white border border-slate-200 p-0.5 shrink-0`}
      />
    );
  }

  // Temporary medical cross + Sahyadri crest concept emblem
  return (
    <svg
      viewBox="0 0 40 40"
      className={`${dim} shrink-0`}
      role="img"
      aria-label={`${hospitalName} concept medical cross emblem`}
    >
      <rect width="40" height="40" rx="10" fill="#123B63" />
      <path
        d="M8 28.5C12.5 23.5 16 25 20 21.5C24 18 27.5 20.5 32 25.5"
        stroke="#13A89E"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
        opacity="0.9"
      />
      <rect x="17.5" y="9" width="5" height="15" rx="1.2" fill="#FFFFFF" />
      <rect x="12.5" y="14" width="15" height="5" rx="1.2" fill="#FFFFFF" />
    </svg>
  );
};
