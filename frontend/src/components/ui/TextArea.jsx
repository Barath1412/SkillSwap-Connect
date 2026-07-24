import React, { forwardRef } from 'react';

const TextArea = forwardRef(({
  label,
  error,
  required = false,
  helperText,
  className = '',
  id,
  rows = 4,
  maxLength,
  value = '',
  ...props
}, ref) => {
  const textareaId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={textareaId} className="block text-sm font-semibold text-gray-700">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        maxLength={maxLength}
        value={value}
        className={`w-full rounded-xl border ${
          error
            ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
            : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
        } bg-white px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 shadow-sm transition-all focus:outline-none focus:ring-2 ${className}`}
        {...props}
      />
      <div className="flex justify-between items-center text-xs">
        <div>
          {error && <p className="text-red-600 font-medium">{error}</p>}
          {!error && helperText && <p className="text-gray-500">{helperText}</p>}
        </div>
        {maxLength && (
          <span className="text-gray-400 font-medium ml-auto">
            {typeof value === 'string' ? value.length : 0}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
});

TextArea.displayName = 'TextArea';

export default TextArea;
