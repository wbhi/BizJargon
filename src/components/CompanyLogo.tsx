import { useState } from 'react';

interface CompanyLogoProps {
  name: string;
  monogram: string;
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZES = {
  sm: { box: 'w-9 h-9 text-base rounded-lg' },
  md: { box: 'w-11 h-11 text-lg rounded-xl' },
  lg: { box: 'w-14 h-14 text-2xl rounded-2xl' },
};

export function CompanyLogo({ name, monogram, logoUrl, size = 'md' }: CompanyLogoProps) {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(logoUrl && !imgError);

  return (
    <div
      className={`shrink-0 aspect-square flex items-center justify-center overflow-hidden font-semibold select-none ${SIZES[size].box}`}
      style={{
        backgroundColor: showImage ? '#ffffff' : 'var(--brand-50)',
        border: '1px solid var(--border-default)',
        color: 'var(--brand-700)',
      }}
      aria-hidden="true"
    >
      {showImage ? (
        <img
          src={logoUrl}
          alt={name}
          className="w-full h-full object-contain p-1"
          onError={() => setImgError(true)}
        />
      ) : (
        <span style={{ fontFamily: 'var(--font-serif)' }}>{monogram}</span>
      )}
    </div>
  );
}
