import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };

const base = (size = 20, props: P) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  ...props,
});

export const IconPin = ({ size = 18, ...p }: P) => (
  <svg {...base(size, p)} fill="currentColor" stroke="none"><path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" /></svg>
);
export const IconClose = ({ size = 20, ...p }: P) => (
  <svg {...base(size, p)}><path d="M5 5l14 14M19 5L5 19" /></svg>
);
export const IconChevronLeft = ({ size = 20, ...p }: P) => (
  <svg {...base(size, p)} strokeWidth={2.5}><path d="M15 4l-8 8 8 8" /></svg>
);
export const IconChevronRight = ({ size = 20, ...p }: P) => (
  <svg {...base(size, p)} strokeWidth={2.5}><path d="M9 4l8 8-8 8" /></svg>
);
export const IconChevronDown = ({ size = 18, ...p }: P) => (
  <svg {...base(size, p)} strokeWidth={2.5}><path d="M5 9l7 7 7-7" /></svg>
);
export const IconAlarm = ({ size = 14, ...p }: P) => (
  <svg {...base(size, p)}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M5 3L2 6M22 6l-3-3" /></svg>
);
export const IconTicket = ({ size = 18, ...p }: P) => (
  <svg {...base(size, p)}><path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z" /><path d="M12 9.2l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 11.3l2-.3z" fill="currentColor" strokeWidth={0.5} /></svg>
);
export const IconBag = ({ size = 18, ...p }: P) => (
  <svg {...base(size, p)}><path d="M6 8h12l-1 13H7z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
);
export const IconZoomIn = ({ size = 18, ...p }: P) => (
  <svg {...base(size, p)}><circle cx="10.5" cy="10.5" r="6.5" /><path d="M21 21l-5.5-5.5M10.5 7.5v6M7.5 10.5h6" /></svg>
);
export const IconZoomOut = ({ size = 18, ...p }: P) => (
  <svg {...base(size, p)}><circle cx="10.5" cy="10.5" r="6.5" /><path d="M21 21l-5.5-5.5M7.5 10.5h6" /></svg>
);
export const IconFullscreen = ({ size = 18, ...p }: P) => (
  <svg {...base(size, p)}><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /><path d="M4 4l5 5M20 4l-5 5M4 20l5-5M20 20l-5-5" /></svg>
);
export const IconInfo = ({ size = 16, ...p }: P) => (
  <svg {...base(size, p)}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
);
export const IconPlusCircle = ({ size = 20, ...p }: P) => (
  <svg {...base(size, p)} strokeWidth={1.6}><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></svg>
);
export const IconMinusCircle = ({ size = 20, ...p }: P) => (
  <svg {...base(size, p)} strokeWidth={1.6}><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></svg>
);
export const IconPlus = ({ size = 18, ...p }: P) => (
  <svg {...base(size, p)} strokeWidth={2.6}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconCheck = ({ size = 14, ...p }: P) => (
  <svg {...base(size, p)} strokeWidth={3}><path d="M4 12l5 5L20 6" /></svg>
);
export const IconPerson = ({ size = 12, ...p }: P) => (
  <svg {...base(size, p)} fill="currentColor" stroke="none"><circle cx="12" cy="7.5" r="4.5" /><path d="M3 21v-2c0-3 6-4.5 9-4.5s9 1.5 9 4.5v2z" /></svg>
);
export const IconWheelchair = ({ size = 12, ...p }: P) => (
  <svg {...base(size, p)}><circle cx="11" cy="3.5" r="1.6" fill="currentColor" /><path d="M11 6v7h6l2 6" /><path d="M11 9h5" /><path d="M8 10.5a5.5 5.5 0 1 0 7.5 7" /></svg>
);
export const IconEye = ({ size = 20, ...p }: P) => (
  <svg {...base(size, p)} fill="currentColor" stroke="none"><path d="M12 5C6.5 5 2.7 8.6 1 12c1.7 3.4 5.5 7 11 7s9.3-3.6 11-7c-1.7-3.4-5.5-7-11-7zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" /></svg>
);
export const IconSearch = ({ size = 18, ...p }: P) => (
  <svg {...base(size, p)}><circle cx="10.5" cy="10.5" r="6.5" /><path d="M21 21l-5.5-5.5" /></svg>
);
export const IconUser = ({ size = 20, ...p }: P) => (
  <svg {...base(size, p)} fill="currentColor" stroke="none"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm0 14a8 8 0 0 1-6.2-2.95C7 15.4 9.7 14.5 12 14.5s5 .9 6.2 2.55A8 8 0 0 1 12 20z" /></svg>
);
export const IconUserOutline = ({ size = 14, ...p }: P) => (
  <svg {...base(size, p)}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="3" /><path d="M6.5 18.5c1.3-2 3.3-3 5.5-3s4.2 1 5.5 3" /></svg>
);
export const IconHeart = ({ size = 16, ...p }: P) => (
  <svg {...base(size, p)}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
);
export const IconClock = ({ size = 16, ...p }: P) => (
  <svg {...base(size, p)} fill="currentColor" stroke="none"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 10.6l3.2 3.2-1.4 1.4L11 13.4V6h2z" /></svg>
);
export const IconList = ({ size = 16, ...p }: P) => (
  <svg {...base(size, p)}><rect x="3.5" y="4.5" width="17" height="15" rx="1" /><path d="M7 9h10M7 12h10M7 15h10" /></svg>
);
export const IconLines = ({ size = 16, ...p }: P) => (
  <svg {...base(size, p)}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);
export const IconClapper = ({ size = 16, ...p }: P) => (
  <svg {...base(size, p)}><rect x="3" y="9" width="18" height="11" rx="1" /><path d="M3 9l2-5 16 0-2 5M8 4l-1.5 5M13 4l-1.5 5M18 4l-1.5 5" /></svg>
);
export const IconCalendar = ({ size = 14, ...p }: P) => (
  <svg {...base(size, p)}><rect x="3.5" y="5" width="17" height="15" rx="1.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
);
export const IconSliders = ({ size = 26, ...p }: P) => (
  <svg {...base(size, p)} strokeWidth={2.4}><path d="M5 6h7M16 6h3M5 12h3M12 12h7M5 18h9M18 18h1" /><path d="M14 4v4M10 10v4M16 16v4" /></svg>
);
export const IconCamera = ({ size = 16, ...p }: P) => (
  <svg {...base(size, p)}><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.3" /></svg>
);
export const IconFilm = ({ size = 14, ...p }: P) => (
  <svg {...base(size, p)}><rect x="4" y="3" width="16" height="18" rx="1" /><path d="M8 3v18M16 3v18M4 8h4M4 12h4M4 16h4M16 8h4M16 12h4M16 16h4" /></svg>
);
export const IconWarning = ({ size = 18, ...p }: P) => (
  <svg {...base(size, p)}><path d="M12 3L2 20h20z" /><path d="M12 10v4M12 17h.01" /></svg>
);
export const IconStar = ({ size = 12, ...p }: P) => (
  <svg {...base(size, p)}><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>
);
export const IconGoogle = ({ size = 16 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 10.2H12v3.9h5.5c-.5 2.5-2.7 4.1-5.5 4.1a6.2 6.2 0 1 1 4-10.9l2.9-2.8A10.2 10.2 0 1 0 12 22.2c5.9 0 9.8-4.1 9.8-9.9 0-.7-.1-1.4-.2-2.1z" /></svg>
);
export const IconApple = ({ size = 16 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M16.4 12.6c0-2.5 2-3.7 2.1-3.8-1.2-1.7-3-1.9-3.6-2-1.5-.2-3 .9-3.8.9-.8 0-2-.9-3.3-.9-1.7 0-3.3 1-4.2 2.5-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.3.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.8-1-2.8-4.1zM14 5.1c.7-.8 1.2-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z" /></svg>
);
export const IconSpinner = ({ size = 16 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className="spin" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round"><path d="M12 3a9 9 0 1 1-9 9" /></svg>
);
export const IconMail = ({ size = 18, ...p }: P) => (
  <svg {...base(size, p)}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
);
export const IconLogout = ({ size = 16, ...p }: P) => (
  <svg {...base(size, p)}><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M10 12h8M15 9l3 3-3 3M10 3v4M10 17v4" /></svg>
);
