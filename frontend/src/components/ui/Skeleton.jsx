import React from 'react';

export default function Skeleton({
  variant = 'rectangular',
  className = '',
  width,
  height,
  ...props
}) {
  const variants = {
    text: 'rounded-md h-4 w-full',
    circular: 'rounded-full',
    rectangular: 'rounded-xl'
  };

  const variantClass = variants[variant] || variants.rectangular;
  const style = {
    width: width || undefined,
    height: height || undefined
  };

  return (
    <div
      className={`animate-pulse bg-gray-200/80 ${variantClass} ${className}`}
      style={style}
      {...props}
    />
  );
}
