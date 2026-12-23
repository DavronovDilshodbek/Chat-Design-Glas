import type { PresenceStatus } from '../types/messenger';

interface AvatarProps {
  name: string;
  initials: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  presence?: PresenceStatus;
  showPresence?: boolean;
  variantIndex?: number;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-9 w-9 text-[11px]',
  md: 'h-12 w-12 text-[13px]',
  lg: 'h-14 w-14 text-[15px]',
  xl: 'h-20 w-20 text-xl',
};

const PRESENCE_DOT_SIZES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-2.5 w-2.5 border-[1.5px]',
  md: 'h-3 w-3 border-2',
  lg: 'h-3.5 w-3.5 border-2',
  xl: 'h-4 w-4 border-2',
};

const SPECULAR_ANGLES = [
  '135deg',
  '160deg',
  '115deg',
  '195deg',
  '145deg',
];

function computeVariantIndex(initials: string, explicit?: number): number {
  if (typeof explicit === 'number') return explicit;
  let hash = 0;
  for (let i = 0; i < initials.length; i++) {
    hash += initials.charCodeAt(i);
  }
  return hash % SPECULAR_ANGLES.length;
}

export function Avatar({
  name,
  initials,
  size = 'md',
  presence = 'offline',
  showPresence = true,
  variantIndex,
}: AvatarProps) {
  const angle = SPECULAR_ANGLES[computeVariantIndex(initials, variantIndex)];

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      aria-label={name}
    >
      <div
        className={`${SIZE_CLASSES[size]} lg-crystal-orb relative flex items-center justify-center overflow-hidden rounded-full`}
      >
        {/* Upper optical lens crescent reflection */}
        <span
          aria-hidden="true"
          style={{
            background: `linear-gradient(${angle}, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.08) 42%, transparent 65%)`,
          }}
          className="pointer-events-none absolute inset-[2px] rounded-full opacity-90"
        />

        {/* Delicate inner refractive ring */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3px] rounded-full border border-black/[0.08] dark:border-white/[0.12]"
        />

        {/* Luminous monochrome monogram */}
        <span className="relative z-10 font-display font-semibold tracking-[0.04em] text-zinc-900 dark:text-zinc-100 dark:drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] select-none">
          {initials}
        </span>

        {/* Bottom caustic bounce highlight */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[20%] bottom-[2px] h-[2px] rounded-full bg-white/75 dark:bg-white/30 blur-[1px]"
        />
      </div>

      {showPresence && presence === 'online' && (
        <span
          title="Active now"
          aria-label="Online"
          className={`${PRESENCE_DOT_SIZES[size]} absolute -bottom-0.5 -right-0.5 rounded-full border-[#f0f0f4] dark:border-[#09090b] bg-zinc-900 dark:bg-white shadow-[0_0_8px_rgba(0,0,0,0.22)] dark:shadow-[0_0_10px_rgba(255,255,255,0.85)]`}
        />
      )}
      {showPresence && presence === 'away' && (
        <span
          title="Away"
          aria-label="Away"
          className={`${PRESENCE_DOT_SIZES[size]} absolute -bottom-0.5 -right-0.5 rounded-full border-[#f0f0f4] dark:border-[#09090b] bg-zinc-400 dark:bg-zinc-500`}
        />
      )}
    </div>
  );
}
