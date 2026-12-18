const variants = {
  primary:
    'bg-brand-600 text-white shadow-sm hover:bg-brand-700 focus-visible:outline-brand-600 disabled:bg-brand-300',
  secondary:
    'border border-line bg-white text-ink hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-brand-600',
  subtle:
    'bg-transparent text-ink-soft hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-brand-600',
};

export default function Button({
  children,
  className = '',
  disabled = false,
  icon,
  onClick,
  type = 'button',
  variant = 'primary',
  ...buttonProps
}) {
  return (
    <button
      {...buttonProps}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
      disabled={disabled}
      onClick={onClick}
      type={type}
    >
      {children}
      {icon}
    </button>
  );
}
