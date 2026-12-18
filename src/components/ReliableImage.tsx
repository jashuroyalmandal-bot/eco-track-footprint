import React, { useState } from 'react';
import { Leaf } from 'lucide-react';

interface ReliableImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  FallbackIcon?: React.ComponentType<{ className?: string }>;
}

export function ReliableImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  FallbackIcon = Leaf,
}: ReliableImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 text-emerald-100 p-4 ${className}`}
      >
        <FallbackIcon className="w-7 h-7 text-emerald-300" />
        {fallbackLabel && (
          <span className="text-xs font-medium text-center text-emerald-100/90 max-w-[180px] truncate">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
