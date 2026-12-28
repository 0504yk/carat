import { useState } from 'react';

interface MediaFrameProps {
  src: string;
  alt: string;
  title?: string;
  subtitle?: string;
  className?: string;
  imgClassName?: string;
}

export function MediaFrame({
  src,
  alt,
  title,
  subtitle,
  className = '',
  imgClassName = ''
}: MediaFrameProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-[#EAE4F2] text-[#211A2C] p-8 text-center select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-10 h-px bg-[#5B3E8E]/40 mb-4" />
        {title && (
          <p className="font-display text-2xl font-semibold tracking-tight text-[#211A2C]">
            {title}
          </p>
        )}
        {subtitle && (
          <p className="mt-2 text-xs text-[#574E66] tracking-wide">{subtitle}</p>
        )}
        <div className="w-10 h-px bg-[#5B3E8E]/40 mt-4" />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#F2EFF7] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover transition-transform duration-300 ease-out ${imgClassName}`}
      />
    </div>
  );
}
