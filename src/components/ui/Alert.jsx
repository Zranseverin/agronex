import { AlertCircle } from 'lucide-react';

export default function Alert({ children, className = '' }) {
  return <div role="alert" className={`flex gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 ${className}`}><AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /><div>{children}</div></div>;
}
