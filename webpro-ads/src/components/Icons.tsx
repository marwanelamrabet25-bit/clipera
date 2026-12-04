import React from 'react';
type P = { size?: number; color?: string; stroke?: number; style?: React.CSSProperties };
const S: React.FC<P & { children: React.ReactNode; vb?: string }> = ({ size = 48, color = 'currentColor', stroke = 2, style, children, vb = '0 0 24 24' }) => (
  <svg width={size} height={size} viewBox={vb} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" style={style}>{children}</svg>
);
export const IPhone: React.FC<P> = (p) => <S {...p}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" /></S>;
export const IMail: React.FC<P> = (p) => <S {...p}><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></S>;
export const IMsg: React.FC<P> = (p) => <S {...p}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></S>;
export const ISearch: React.FC<P> = (p) => <S {...p}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></S>;
export const ICheck: React.FC<P> = (p) => <S {...p}><path d="M20 6 9 17l-5-5" /></S>;
export const IClock: React.FC<P> = (p) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></S>;
export const ICal: React.FC<P> = (p) => <S {...p}><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></S>;
export const IPin: React.FC<P> = (p) => <S {...p}><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></S>;
export const IPlay: React.FC<P> = (p) => <S {...p}><path d="M7 4v16l13-8z" /></S>;
export const IImage: React.FC<P> = (p) => <S {...p}><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-5-5L5 21" /></S>;
export const IText: React.FC<P> = (p) => <S {...p}><path d="M4 7V4h16v3M9 20h6M12 4v16" /></S>;
export const IHash: React.FC<P> = (p) => <S {...p}><path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18" /></S>;
export const IGrid: React.FC<P> = (p) => <S {...p}><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></S>;
export const ILaptop: React.FC<P> = (p) => <S {...p}><rect x="4" y="4" width="16" height="11" rx="1.5" /><path d="M2 19h20" /></S>;
export const IMobile: React.FC<P> = (p) => <S {...p}><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></S>;
export const IUsers: React.FC<P> = (p) => <S {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5" /></S>;
// métiers (pictos au trait, sans personnes)
export const IPlane: React.FC<P> = (p) => <S {...p}><path d="M3 14h13l3-3H8z" /><path d="M5 14v3M14 14v3M8 11V8h5v3" /></S>; // rabot
export const IShop: React.FC<P> = (p) => <S {...p}><path d="M3 9l1.5-5h15L21 9M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z" /><path d="M5 13v8h14v-8M10 21v-5h4v5" /></S>;
export const IBag: React.FC<P> = (p) => <S {...p}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" /></S>;
export const IScissors: React.FC<P> = (p) => <S {...p}><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12" /></S>;
export const IWrench: React.FC<P> = (p) => <S {...p}><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" /></S>;
export const IChef: React.FC<P> = (p) => <S {...p}><path d="M6 13a4 4 0 1 1 2-7.5 4 4 0 0 1 8 0A4 4 0 1 1 18 13v7H6z" /><path d="M6 17h12" /></S>;
export const IBread: React.FC<P> = (p) => <S {...p}><path d="M5 11a7 4 0 0 1 14 0v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" /><path d="M9 11l1 3M13 10l1 3" /></S>;
export const IHeart: React.FC<P> = (p) => <S {...p}><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z" /></S>;
export const ISend: React.FC<P> = (p) => <S {...p}><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" /></S>;
