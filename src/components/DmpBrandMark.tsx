import React, { useState } from 'react';
import { Factory } from 'lucide-react';
import { DMP_IMAGES } from '../data/defaultReportData';

interface DmpBrandMarkProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

export const DmpBrandMark: React.FC<DmpBrandMarkProps> = ({
  variant = 'dark',
  size = 'md',
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const heightClass = size === 'sm' ? 'h-8' : size === 'lg' ? 'h-11' : 'h-9';
  const imgSrc = variant === 'light' ? DMP_IMAGES.logoWhite : DMP_IMAGES.logoColor;
  const logoError = failedSrc === imgSrc;

  if (logoError) {
    return (
      <div
        className={`inline-flex items-center justify-center font-extrabold tracking-tight rounded-md px-2.5 py-1 ${
          variant === 'light'
            ? 'bg-white/10 text-white'
            : 'bg-[#0B2240] text-white'
        }`}
      >
        DMP
      </div>
    );
  }

  return (
    <div className="inline-flex items-center shrink-0">
      <img
        key={imgSrc}
        src={imgSrc}
        alt="Дарханы Төмөрлөгийн Үйлдвэр ХХК лого"
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(imgSrc)}
        className={`${heightClass} w-auto object-contain select-none`}
      />
    </div>
  );
};

interface SlideImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const SlideImage: React.FC<SlideImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle = 'Дарханы Төмөрлөгийн Үйлдвэр ХХК',
}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0B2240] via-[#132F54] to-[#1E293B] text-white p-6 ${className}`}
      >
        <Factory className="w-10 h-10 text-orange-400 mb-3 opacity-80" />
        <p className="text-xs font-medium tracking-wide text-slate-300 text-center">
          {fallbackTitle}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};

export const DmpPrintLogo: React.FC<{ className?: string }> = ({ className = '' }) => (
  <img
    src={DMP_IMAGES.logoColor}
    alt="Дарханы Төмөрлөгийн Үйлдвэр ХХК лого"
    className={`h-9 w-auto object-contain select-none ${className}`}
  />
);
