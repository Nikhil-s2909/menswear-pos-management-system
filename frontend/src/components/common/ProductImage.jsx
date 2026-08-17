import React, { useState, useEffect } from 'react';
import { Shirt } from 'lucide-react';

const resolveImageUrl = (url) => {
  if (!url) return null;
  if (typeof url !== 'string') return null;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const hostname = typeof window !== 'undefined' ? window.location.hostname || 'localhost' : 'localhost';
  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `http://${hostname}:8000${cleanPath}`;
};

export const ProductImage = ({
  src,
  alt = 'Product Image',
  size = '100%',
  height,
  width,
  aspectRatio = '1/1',
  objectFit = 'cover',
  borderRadius = 'var(--radius-md)',
  fallbackIcon: FallbackIcon = Shirt,
  iconSize = 24,
  style = {}
}) => {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [src]);

  const resolvedSrc = resolveImageUrl(src);
  const hasImage = resolvedSrc && !imageError;

  if (!hasImage) {
    return (
      <div
        style={{
          width: width || size,
          height: height || (aspectRatio ? 'auto' : size),
          aspectRatio: aspectRatio,
          borderRadius: borderRadius,
          background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.1), rgba(15, 23, 42, 0.4))',
          border: '1px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-muted)',
          overflow: 'hidden',
          flexShrink: 0,
          ...style
        }}
      >
        <FallbackIcon size={iconSize} style={{ opacity: 0.6, color: 'var(--accent-primary)' }} />
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading="lazy"
      onError={() => setImageError(true)}
      style={{
        width: width || size,
        height: height || (aspectRatio ? 'auto' : size),
        aspectRatio: aspectRatio,
        objectFit: objectFit,
        borderRadius: borderRadius,
        border: '1px solid var(--border-color)',
        display: 'block',
        flexShrink: 0,
        ...style
      }}
    />
  );
};

export default ProductImage;
