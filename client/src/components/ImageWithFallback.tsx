import { useState } from 'react';
import { Compass } from 'lucide-react';

export function ImageWithFallback({
  src,
  alt,
  className = '',
}: {
  src?: string | null;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0B1F3A] via-[#132C4E] to-[#1D3E6B] text-white/75 ${className}`}
      >
        <Compass className="h-8 w-8 mb-1 opacity-70" />
        <span className="text-[11px] font-medium tracking-wide uppercase px-3 text-center line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
