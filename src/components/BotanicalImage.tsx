import React, { useEffect, useRef, useState } from 'react';
import { Sprout } from 'lucide-react';
import { sanitizeImageUrl } from '../lib/security';

interface BotanicalImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
  priority?: boolean;
}

function resolveAssetUrl(src?: string): string | undefined {
  const safe = sanitizeImageUrl(src);
  if (!safe) return undefined;
  if (safe.startsWith('/src/assets/') || safe.startsWith('/assets/')) {
    const base = import.meta.env.BASE_URL || './';
    const cleanBase = base.endsWith('/') ? base : `${base}/`;
    return `${cleanBase}${safe.replace(/^\/+/, '')}`;
  }
  return safe;
}

export const BotanicalImage: React.FC<BotanicalImageProps> = ({
  src,
  alt,
  className = '',
  aspectClass = '',
  priority = false,
}) => {
  const resolvedSrc = resolveAssetUrl(src);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(priority);

  useEffect(() => {
    setFailed(false);
    if (priority || (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0)) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [priority, resolvedSrc]);

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFECE4] text-[#244B37]/70 p-6 text-center ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sprout className="w-8 h-8 mb-2 stroke-[1.5]" />
        <span className="text-xs font-medium tracking-wide text-[#5C645C] max-w-[180px] truncate">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      ref={imgRef}
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`${aspectClass} ${className} transition-opacity duration-200 ${
        loaded ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
};
