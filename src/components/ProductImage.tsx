import { useState } from 'react';
import { Candy } from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
  title: string;
  className?: string;
  focusClass?: string;
}

export function ProductImage({
  src,
  alt,
  title,
  className = '',
  focusClass = 'object-center',
}: ProductImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFECE6] text-[#57534E] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Candy className="w-8 h-8 mb-2 text-[#B91C1C]" aria-hidden="true" />
        <span className="text-sm font-medium text-[#1C1917]">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`w-full h-full object-cover ${focusClass} ${className}`}
      loading="lazy"
    />
  );
}
