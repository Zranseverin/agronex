import { LoaderCircle } from 'lucide-react';

const variants = {
  primary: 'bg-brand text-white hover:bg-brand-dark',
  secondary: 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50',
};

export default function Button({ children, loading = false, disabled, variant = 'primary', className = '', type = 'button', ...props }) {
  return (
    <button type={type} disabled={disabled || loading} aria-busy={loading} className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`} {...props}>
      {loading && <LoaderCircle aria-hidden="true" className="h-5 w-5 motion-safe:animate-spin" />}
      {children}
    </button>
  );
}
