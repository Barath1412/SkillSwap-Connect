import React, { useState } from 'react';

export default function Avatar({
  src,
  name = '',
  alt = '',
  size = 'md',
  className = '',
  status,
  ...props
}) {
  const [imgError, setImgError] = useState(false);

  const sizes = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-xl'
  };

  const statusSizes = {
    xs: 'w-1.5 h-1.5',
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
    lg: 'w-3 h-3',
    xl: 'w-4 h-4'
  };

  const getInitials = (str) => {
    if (!str) return 'U';
    const parts = str.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return str.slice(0, 2).toUpperCase();
  };

  const sizeClass = sizes[size] || sizes.md;
  const initials = getInitials(name || alt);

  return (
    <div className={`relative inline-block shrink-0 ${className}`} {...props}>
      {src && !imgError ? (
        <img
          src={src}
          alt={alt || name || 'Avatar'}
          onError={() => setImgError(true)}
          className={`${sizeClass} rounded-full object-cover border border-gray-100 shadow-sm`}
        />
      ) : (
        <div
          className={`${sizeClass} rounded-full bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold flex items-center justify-center shadow-sm select-none`}
        >
          {initials}
        </div>
      )}
      {status && (
        <span
          className={`absolute bottom-0 right-0 rounded-full ring-2 ring-white ${
            statusSizes[size] || statusSizes.md
          } ${status === 'online' ? 'bg-emerald-500' : status === 'busy' ? 'bg-rose-500' : 'bg-gray-400'}`}
        />
      )}
    </div>
  );
}
