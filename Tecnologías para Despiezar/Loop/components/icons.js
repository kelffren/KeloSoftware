// Inline SVG icons. Filled paths for the action rail come straight from the design.
const S = ({ size = 24, children, fill = "none", stroke = "currentColor", sw = 1.8, className, ...rest }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={fill}
    stroke={stroke}
    strokeWidth={sw}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    {...rest}
  >
    {children}
  </svg>
);

export const PATHS = {
  heart: "M12 21s-8-5-8-11a5 5 0 018-4 5 5 0 018 4c0 6-8 11-8 11z",
  comment:
    "M12 3C6.5 3 2 6.6 2 11c0 2.5 1.4 4.7 3.6 6.2L5 21l4.3-2.3c.9.2 1.8.3 2.7.3 5.5 0 10-3.6 10-8s-4.5-8-10-8z",
  save: "M6 3h12v18l-6-4-6 4z",
  share: "M14 4l8 8-8 8v-5c-6 0-9 2-12 6 1-6 4-11 12-12z",
  note: "M9 18V5l11-2v13M9 18a3 3 0 11-3-3 3 3 0 013 3zm11-2a3 3 0 11-3-3 3 3 0 013 3z",
  home: "M3 11l9-7 9 7v10h-6v-6H9v6H3z",
};

export const SearchIcon = (p) => (
  <S sw={2.2} {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-4-4" />
  </S>
);
export const HomeIcon = ({ active, ...p }) =>
  active ? (
    <S fill="currentColor" stroke="none" {...p}>
      <path d={PATHS.home} />
    </S>
  ) : (
    <S {...p}>
      <path d={PATHS.home} />
    </S>
  );
export const FriendsIcon = ({ active, ...p }) => (
  <S sw={active ? 2.4 : 1.8} {...p}>
    <circle cx="9" cy="8" r="4" fill={active ? "currentColor" : "none"} />
    <path d="M2 20c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 010 8M22 20c0-3-2-5-4-5.5" />
  </S>
);
export const InboxIcon = ({ active, ...p }) => (
  <S fill={active ? "currentColor" : "none"} {...p}>
    <path d="M4 5h16v11H9l-5 4z" />
  </S>
);
export const ProfileIcon = ({ active, ...p }) => (
  <S {...p}>
    <circle cx="12" cy="8" r="4" fill={active ? "currentColor" : "none"} />
    <path d="M4 21c0-4 4-7 8-7s8 3 8 7" fill={active ? "currentColor" : "none"} />
  </S>
);
export const FilledIcon = ({ path, size = 34, fill = "#FFFFFF", className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} aria-hidden="true" className={className}>
    <path d={path} />
  </svg>
);
export const NoteIcon = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true">
    <path d={PATHS.note} />
  </svg>
);
export const PlusIcon = (p) => (
  <S sw={2.6} {...p}>
    <path d="M12 5v14M5 12h14" />
  </S>
);
export const CheckIcon = (p) => (
  <S sw={2.6} {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </S>
);
export const CloseIcon = (p) => (
  <S sw={2.2} {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </S>
);
export const BackIcon = (p) => (
  <S sw={2.2} {...p}>
    <path d="M15 5l-7 7 7 7" />
  </S>
);
export const ChevronRight = (p) => (
  <S sw={2} {...p}>
    <path d="M9 5l7 7-7 7" />
  </S>
);
export const MutedIcon = (p) => (
  <S {...p}>
    <path d="M4 9h4l5-4v14l-5-4H4z" />
    <path d="M17 9l4 6M21 9l-4 6" />
  </S>
);
export const SoundIcon = (p) => (
  <S {...p}>
    <path d="M4 9h4l5-4v14l-5-4H4z" />
    <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" />
  </S>
);
export const PlayIcon = (p) => (
  <svg width={p.size || 24} height={p.size || 24} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={p.className}>
    <path d="M8 5.5v13a1 1 0 001.5.86l10.5-6.5a1 1 0 000-1.72L9.5 4.64A1 1 0 008 5.5z" />
  </svg>
);
export const LinkIcon = (p) => (
  <S {...p}>
    <path d="M10 14a4.5 4.5 0 006.4 0l3-3a4.5 4.5 0 00-6.4-6.4l-1 1" />
    <path d="M14 10a4.5 4.5 0 00-6.4 0l-3 3a4.5 4.5 0 006.4 6.4l1-1" />
  </S>
);
export const ExternalIcon = (p) => (
  <S {...p}>
    <path d="M14 4h6v6M20 4l-9 9" />
    <path d="M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" />
  </S>
);
export const UploadIcon = (p) => (
  <S {...p}>
    <rect x="3" y="3" width="18" height="18" rx="4" />
    <circle cx="9" cy="9" r="2" />
    <path d="M21 16l-5-5-9 9" />
  </S>
);
export const FlipIcon = (p) => (
  <S {...p}>
    <path d="M4 7h11l-3-3M20 17H9l3 3" />
    <path d="M20 7v4M4 17v-4" />
  </S>
);
export const TimerIcon = (p) => (
  <S {...p}>
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2.5 2.5M9 2h6" />
  </S>
);
export const SendIcon = (p) => (
  <S {...p}>
    <path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" />
  </S>
);
export const GiftIcon = (p) => (
  <S {...p}>
    <rect x="3" y="8" width="18" height="13" rx="2" />
    <path d="M3 12h18M12 8v13M12 8c-2-4-6-4-6-1.5S9 8 12 8zm0 0c2-4 6-4 6-1.5S15 8 12 8z" />
  </S>
);
export const EyeIcon = (p) => (
  <S {...p}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </S>
);
export const MenuIcon = (p) => (
  <S sw={2} {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </S>
);
export const GridIcon = (p) => (
  <S {...p}>
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <path d="M4 10h16M4 15h16M10 4v16M15 4v16" />
  </S>
);
export const HeartOutline = (p) => (
  <S {...p}>
    <path d={PATHS.heart} />
  </S>
);
export const BookmarkOutline = (p) => (
  <S {...p}>
    <path d={PATHS.save} />
  </S>
);
export const HashIcon = (p) => (
  <S {...p}>
    <path d="M5 9h15M4 15h15M10 3L8 21M16 3l-2 18" />
  </S>
);
export const TrendIcon = (p) => (
  <S {...p}>
    <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />
  </S>
);
export const ClockIcon = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </S>
);
export const BanIcon = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M5.6 5.6l12.8 12.8" />
  </S>
);
export const MessageIcon = (p) => (
  <S {...p}>
    <path d="M4 5h16v11H9l-5 4z" />
    <path d="M8 10h8M8 13h5" />
  </S>
);
export const AtIcon = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M16 8v5a3 3 0 006 0v-1a10 10 0 10-4 8" />
  </S>
);
export const BellIcon = (p) => (
  <S {...p}>
    <path d="M6 16V11a6 6 0 0112 0v5l2 2H4z" />
    <path d="M10 21h4" />
  </S>
);
export const EditIcon = (p) => (
  <S {...p}>
    <path d="M4 20h4L19 9l-4-4L4 16z" />
  </S>
);
export const RecordDot = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="8" fill="currentColor" stroke="none" />
  </S>
);
export const SparkIcon = (p) => (
  <S {...p}>
    <path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" />
  </S>
);
export const BulbIcon = (p) => (
  <S {...p}>
    <path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0012 3z" />
  </S>
);
export const RocketIcon = (p) => (
  <S {...p}>
    <path d="M12 15l-3-3c1-5 4-8.5 11-9-.5 7-4 10-9 11z" />
    <path d="M9 12l-4 1-2 4 4-1M12 15l-1 4-4 2 1-4" />
    <circle cx="15" cy="9" r="1.5" />
  </S>
);
export const FlowerIcon = (p) => (
  <S {...p}>
    <circle cx="12" cy="8" r="3" />
    <path d="M12 5c0-2 3-3 3-1M12 5c0-2-3-3-3-1M9 8c-2 0-3 3-1 3M15 8c2 0 3 3 1 3" />
    <path d="M12 11v10M12 17c-2-2-4-2-5-1M12 15c2-2 4-2 5-1" />
  </S>
);
