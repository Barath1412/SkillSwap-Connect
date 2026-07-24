import React from 'react';

export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = ''
}) {
  return (
    <div className={`text-center py-12 px-4 max-w-md mx-auto ${className}`}>
      {Icon && (
        <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-blue-600">
          <Icon className="w-8 h-8" />
        </div>
      )}
      {title && (
        <h3 className="text-lg font-bold text-gray-900 mb-1">{title}</h3>
      )}
      {description && (
        <p className="text-sm text-gray-500 mb-6 leading-relaxed">{description}</p>
      )}
      {action && (
        <div className="flex justify-center">{action}</div>
      )}
    </div>
  );
}
