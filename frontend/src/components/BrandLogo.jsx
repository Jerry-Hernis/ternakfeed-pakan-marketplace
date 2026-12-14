export default function BrandLogo({ size = 'md', className = '' }) {
  const sizeClasses = {
    sm: 'h-9 w-9',
    md: 'h-11 w-11',
    lg: 'h-14 w-14',
    xl: 'h-16 w-16',
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-agri-200/80 shadow-sm ${
        sizeClasses[size] || sizeClasses.md
      } ${className}`}
    >
      <img
        src="/images/logo.png"
        alt="Logo TernakFeed"
        className="h-full w-full rounded-full object-cover"
      />
    </span>
  );
}
