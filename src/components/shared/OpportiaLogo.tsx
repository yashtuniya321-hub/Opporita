import { cn } from '@/lib/utils';

export function OpportiaLogo({
  className,
  showTagline = false,
  compact = false,
  inverted = false,
}: {
  className?: string;
  showTagline?: boolean;
  compact?: boolean;
  inverted?: boolean;
}) {
  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="h-9 w-9 shrink-0"
      >
        <rect
          width="40"
          height="40"
          rx="10"
          fill={inverted ? '#FAF8F5' : '#25104F'}
        />
        <path
          d="M10 30V18C10 12.4772 14.4772 8 20 8C25.5228 8 30 12.4772 30 18V30"
          stroke={inverted ? '#25104F' : '#FAF8F5'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          className="door-open-once"
          d="M15 30V19C15 16.2386 17.2386 14 20 14C22.7614 14 25 16.2386 25 19V30"
          stroke="#635BFF"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M8 30H32"
          stroke={inverted ? '#25104F' : '#FAF8F5'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="20" cy="19.5" r="2.3" fill="#FCE0D5" />
      </svg>

      {!compact && (
        <div className="leading-none">
          <div className="flex items-baseline gap-1.5">
            <span
              className={cn(
                'font-serif text-xl tracking-tight font-normal',
                inverted ? 'text-[#F9F9F9]' : 'text-foreground'
              )}
            >
              Opportia
            </span>
            <span className="hidden sm:inline text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              opporita.com
            </span>
          </div>
          {showTagline && (
            <div className="mt-0.5 text-[10px] font-medium tracking-wide text-muted-foreground">
              Opportunities without boundaries.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
