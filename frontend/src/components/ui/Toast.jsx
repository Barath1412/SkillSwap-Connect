import React, { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  const { title, message, type = 'info', duration = 4000 } = toast;

  useEffect(() => {
    if (duration <= 0) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />,
    error: <XCircle className="w-5 h-5 text-rose-500 shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />,
    info: <Info className="w-5 h-5 text-blue-500 shrink-0" />
  };

  const borders = {
    success: 'border-l-4 border-l-emerald-500',
    error: 'border-l-4 border-l-rose-500',
    warning: 'border-l-4 border-l-amber-500',
    info: 'border-l-4 border-l-blue-500'
  };

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 w-full bg-white rounded-xl p-4 shadow-lg border border-gray-100 ${borders[type]} animate-slide-in transition-all`}
    >
      {icons[type]}
      <div className="flex-1 min-w-0">
        {title && <h4 className="text-sm font-semibold text-gray-900">{title}</h4>}
        {message && <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">{message}</p>}
      </div>
      <button
        onClick={onClose}
        className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
