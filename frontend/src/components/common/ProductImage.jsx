import React, { useState } from 'react';
import { Shirt } from 'lucide-react';

export const ProductImage = ({
  src,
  alt = 'Product Image',
  size = '100%',
  height,
  width,
  aspectRatio = '1/1',
  objectFit = 'cover',
  borderRadius = 'var(--radius-md)',
  style = {}
}) => {
  const [imageError, setImageError] = useState(false);

  const hasImage = src && !imageError;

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
        <Shirt size={28} style={{ opacity: 0.5, color: 'var(--accent-primary)' }} />
      </div>
    );
  }

  return (
    <img
      src={src}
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
