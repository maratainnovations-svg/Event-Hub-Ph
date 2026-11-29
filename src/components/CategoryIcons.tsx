import type { ReactElement, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function BaseIcon({ children, ...props }: IconProps) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

/** All — elegant four-square grid */
export function AllCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <rect x="4" y="4" width="6.75" height="6.75" rx="1.75" />
      <rect x="13.25" y="4" width="6.75" height="6.75" rx="1.75" />
      <rect x="4" y="13.25" width="6.75" height="6.75" rx="1.75" />
      <rect x="13.25" y="13.25" width="6.75" height="6.75" rx="1.75" />
    </BaseIcon>
  );
}

/** Photo & Video — camera outline with subtle video play detail */
export function PhotoVideoCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M3.75 8.5A2 2 0 0 1 5.75 6.5h2.1l1.2-1.85a1.2 1.2 0 0 1 1-.55h3.9a1.2 1.2 0 0 1 1 .55l1.2 1.85h2.1a2 2 0 0 1 2 2v8.75a2 2 0 0 1-2 2H5.75a2 2 0 0 1-2-2V8.5Z" />
      <path d="M10.5 10.65v4.45l3.85-2.225-3.85-2.225Z" />
    </BaseIcon>
  );
}

/** Planners — refined clipboard with a checkmark */
export function PlannersCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M9 5.25H7A2 2 0 0 0 5 7.25v11.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7.25a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="3.25" width="6" height="3.5" rx="1.25" />
      <path d="M9.25 13.5 11.2 15.45 14.95 11.5" />
    </BaseIcon>
  );
}

/** Venues — elegant architectural building facade */
export function VenuesCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M3.5 9.25 12 4l8.5 5.25" />
      <path d="M5 9.25h14" />
      <path d="M7.25 9.25v9.5" />
      <path d="M12 9.25v9.5" />
      <path d="M16.75 9.25v9.5" />
      <path d="M4 18.75h16" />
    </BaseIcon>
  );
}

/** Caterers — balanced fork and knife */
export function CaterersCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M7.75 4v5.25a2 2 0 0 0 2 2v0a2 2 0 0 0 2-2V4" />
      <path d="M9.75 4v16" />
      <path d="M15.75 4v16" />
      <path d="M15.75 4c2.1.45 2.75 2.45 2.75 4.75 0 1.85-.85 3-2.75 3.25" />
    </BaseIcon>
  );
}

/** HMUA — open clamshell makeup compact mirror */
export function HmuaCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <ellipse cx="10.25" cy="8.65" rx="4.5" ry="4.75" />
      <path d="M8.35 7.75 10.35 5.75" />
      <ellipse cx="13.5" cy="16.75" rx="6.25" ry="3.35" />
      <path d="M10.75 16.95c1.35.65 3.4.75 5 .2" />
    </BaseIcon>
  );
}

/** Florists — elegant botanical flower */
export function FloristsCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M12 12.75c-2.6 0-4.25-1.65-4.25-4.15 0-1.6.9-3.15 2.3-4.1L12 6.25l1.95-1.75c1.4.95 2.3 2.5 2.3 4.1 0 2.5-1.65 4.15-4.25 4.15Z" />
      <path d="M12 12.75v7.5" />
      <path d="M12 17.5c-2.25 0-3.75-1.15-4.25-3 1.9-.15 3.45.75 4.25 2.15" />
      <path d="M12 17.5c2.25 0 3.75-1.15 4.25-3-1.9-.15-3.45.75-4.25 2.15" />
    </BaseIcon>
  );
}

/** Lights and Sounds — stage spotlight rays paired with sound equalizer bars */
export function SoundsCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M9.5 4h5l1.35 3.25H8.15L9.5 4Z" />
      <path d="M6.75 9.75 4.25 14.5" />
      <path d="M17.25 9.75 19.75 14.5" />
      <path d="M9 13.75v5.5" />
      <path d="M12 11.25v8" />
      <path d="M15 13.75v5.5" />
    </BaseIcon>
  );
}

/** Photo — professional camera outline */
export function PhotoCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M3.75 8.5A2 2 0 0 1 5.75 6.5h2.1l1.2-1.85a1.2 1.2 0 0 1 1-.55h3.9a1.2 1.2 0 0 1 1 .55l1.2 1.85h2.1a2 2 0 0 1 2 2v8.75a2 2 0 0 1-2 2H5.75a2 2 0 0 1-2-2V8.5Z" />
      <circle cx="12" cy="12.75" r="3.25" />
    </BaseIcon>
  );
}

/** Video — minimal video camera */
export function VideoCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <rect x="3.5" y="7" width="12.25" height="10" rx="2.25" />
      <path d="M15.75 10.35 20.5 7.7v8.6l-4.75-2.65" />
    </BaseIcon>
  );
}

/** Photoman — stacked photo gallery line icon */
export function PhotomanCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <rect x="3.5" y="6.75" width="13.75" height="13.75" rx="2.25" />
      <path d="M7.25 6.75v-1A2.25 2.25 0 0 1 9.5 3.5h8.75A2.25 2.25 0 0 1 20.5 5.75V14.5a2.25 2.25 0 0 1-2.25 2.25h-1" />
      <circle cx="7.75" cy="11.25" r="1.35" />
      <path d="m4.25 18.25 3.6-3.6a1.1 1.1 0 0 1 1.55 0l2.35 2.35" />
      <path d="m11 16.25 1.65-1.65a1.1 1.1 0 0 1 1.55 0l3 3" />
    </BaseIcon>
  );
}

/** Hosts — handheld wireless stage microphone */
export function HostsCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="7.25" r="3.75" />
      <path d="M8.35 7.25h7.3" />
      <path d="M9.65 10.25 10.35 12.75v6a1.65 1.65 0 0 0 3.3 0v-6l.7-2.5" />
      <path d="M10.35 13.25h3.3" />
    </BaseIcon>
  );
}

/** Cakes — minimal layered cake */
export function CakesCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M4.5 19.75h15" />
      <path d="M6 19.75v-4.25a1.5 1.5 0 0 1 1.5-1.5h9a1.5 1.5 0 0 1 1.5 1.5v4.25" />
      <path d="M8.25 14v-3.5A1.5 1.5 0 0 1 9.75 9h4.5a1.5 1.5 0 0 1 1.5 1.5V14" />
      <path d="M12 9V6.5" />
      <path d="M12 3.75c.85.85.85 1.85 0 2.45-.85-.6-.85-1.6 0-2.45Z" />
    </BaseIcon>
  );
}

/** Gowns — graceful wedding dress silhouette */
export function GownsCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M9.5 4.25 12 6.25l2.5-2 .85 4.5-.85 1.5H9.5l-.85-1.5.85-4.5Z" />
      <path d="M9.5 10.25 5.75 19.25c2 .65 4.1.9 6.25.9s4.25-.25 6.25-.9l-3.75-9" />
    </BaseIcon>
  );
}

/** Booths — recognizable photo booth kiosk silhouette */
export function BoothsCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <rect x="5.25" y="3.75" width="13.5" height="16.5" rx="2.5" />
      <circle cx="12" cy="8.75" r="2.25" />
      <rect x="8.25" y="13.5" width="7.5" height="3.75" rx="1" />
    </BaseIcon>
  );
}

/** Rentals — bridal wedding car outline with ribbon / heart motif */
export function RentalsCategoryIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M3 14h18v-3a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v3z" />
      <path d="M5 9l2.5-4h9L19 9" />
      <circle cx="7" cy="15" r="2.5" />
      <circle cx="17" cy="15" r="2.5" />
      <path d="M12 5c-1.1 0-2-.9-2-2s2-2 2-2 2 .9 2 2-0.9 2-2 2z" />
      <path d="M9 5l6 2" />
      <path d="M15 5l-6 2" />
    </BaseIcon>
  );
}

export const CATEGORY_ICON_MAP: Record<string, (props: IconProps) => ReactElement> = {
  All: AllCategoryIcon,
  'Photo & Video': PhotoVideoCategoryIcon,
  Planners: PlannersCategoryIcon,
  Venues: VenuesCategoryIcon,
  Caterers: CaterersCategoryIcon,
  'Hair & Makeup': HmuaCategoryIcon,
  'Florists & Styling': FloristsCategoryIcon,
  'Lights and Sounds': SoundsCategoryIcon,
  Photographer: PhotoCategoryIcon,
  Videographer: VideoCategoryIcon,
  Photoman: PhotomanCategoryIcon,
  Hosts: HostsCategoryIcon,
  'Cakes & Sweets': CakesCategoryIcon,
  Gowns: GownsCategoryIcon,
  Photobooth: BoothsCategoryIcon,
  Rentals: RentalsCategoryIcon,
};
