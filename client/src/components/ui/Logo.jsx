import { Link } from 'react-router-dom';

export function HeartStitch({ className = 'size-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M12 20s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Logo({ className = '', onClick, showCredit = true }) {
  const alignClass = className.includes('items-') ? '' : 'items-center';

  return (
    <div className={`inline-flex flex-col leading-none ${alignClass} ${className}`}>
      <Link
        to="/"
        onClick={onClick}
        className="inline-flex items-center gap-1.5 font-script whitespace-nowrap text-charcoal transition-colors hover:text-terracotta"
        aria-label="Sew Lets Face It - home"
      >
        <span className="brand-name text-[1.9rem] sm:text-[2.1rem]">Sew Lets Face It</span>
        <HeartStitch className="size-6 -translate-y-0.5" />
      </Link>
      {showCredit && (
        <Link
          to="/web-development"
          onClick={onClick}
          className="mt-2 text-[10px] sm:text-[11px] font-sans tracking-[0.14em] text-muted/75 hover:text-terracotta transition-colors"
          aria-label="Web design & development by Fixhance"
        >
          by Fixhance
        </Link>
      )}
    </div>
  );
}
