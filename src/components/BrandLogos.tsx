import { memo, useId } from 'react';
import type { BrandKey } from '../utils/brandMatch';

export interface BrandStyle {
  background: string;
  shadowColor: string;
  isLightSurface?: boolean;
}

export const BRAND_STYLES: Record<BrandKey, BrandStyle> = {
  netflix: {
    background: 'linear-gradient(160deg, #161618 0%, #09090B 100%)',
    shadowColor: 'rgba(229, 9, 20, 0.42)',
  },
  spotify: {
    background: 'linear-gradient(160deg, #191B1A 0%, #0D0F0E 100%)',
    shadowColor: 'rgba(30, 215, 96, 0.38)',
  },
  youtube: {
    background: 'linear-gradient(165deg, #FFFFFF 0%, #F1F5F9 100%)',
    shadowColor: 'rgba(255, 0, 0, 0.36)',
    isLightSurface: true,
  },
  icloud: {
    background: 'linear-gradient(165deg, #FFFFFF 0%, #E8F4FF 100%)',
    shadowColor: 'rgba(56, 189, 248, 0.42)',
    isLightSurface: true,
  },
  chatgpt: {
    background: 'linear-gradient(155deg, #14B58D 0%, #0E8F6E 100%)',
    shadowColor: 'rgba(16, 163, 127, 0.48)',
  },
  vieon: {
    background: 'linear-gradient(155deg, #0E1F38 0%, #071020 100%)',
    shadowColor: 'rgba(0, 210, 106, 0.38)',
  },
  apple_music: {
    background: 'linear-gradient(160deg, #FA586A 0%, #FA233B 100%)',
    shadowColor: 'rgba(250, 35, 59, 0.45)',
  },
  apple_tv: {
    background: 'linear-gradient(160deg, #27272A 0%, #09090B 100%)',
    shadowColor: 'rgba(15, 23, 42, 0.45)',
  },
  apple_fitness: {
    background: 'linear-gradient(155deg, #A3E635 0%, #65A30D 100%)',
    shadowColor: 'rgba(132, 204, 22, 0.42)',
  },
  google_one: {
    background: 'linear-gradient(165deg, #FFFFFF 0%, #F1F5F9 100%)',
    shadowColor: 'rgba(66, 133, 244, 0.38)',
    isLightSurface: true,
  },
  onedrive: {
    background: 'linear-gradient(165deg, #FFFFFF 0%, #EBF5FF 100%)',
    shadowColor: 'rgba(0, 120, 212, 0.4)',
    isLightSurface: true,
  },
  dropbox: {
    background: 'linear-gradient(155deg, #0A6CFF 0%, #0052D6 100%)',
    shadowColor: 'rgba(0, 97, 255, 0.45)',
  },
  mega: {
    background: 'linear-gradient(155deg, #E53238 0%, #C41E24 100%)',
    shadowColor: 'rgba(217, 39, 46, 0.45)',
  },
  proton: {
    background: 'linear-gradient(155deg, #7C5CFF 0%, #5B38E8 100%)',
    shadowColor: 'rgba(109, 74, 255, 0.45)',
  },
  pcloud: {
    background: 'linear-gradient(155deg, #22D3EE 0%, #0EA5BE 100%)',
    shadowColor: 'rgba(25, 194, 216, 0.42)',
  },
  backblaze: {
    background: 'linear-gradient(155deg, #EF2D38 0%, #C61722 100%)',
    shadowColor: 'rgba(226, 30, 41, 0.45)',
  },
  terabox: {
    background: 'linear-gradient(155deg, #3B82F6 0%, #1D4ED8 100%)',
    shadowColor: 'rgba(37, 99, 235, 0.44)',
  },
  nordvpn: {
    background: 'linear-gradient(155deg, #4E91FF 0%, #2B5CE6 100%)',
    shadowColor: 'rgba(70, 135, 255, 0.45)',
  },
  notion: {
    background: 'linear-gradient(165deg, #FFFFFF 0%, #F3F4F6 100%)',
    shadowColor: 'rgba(15, 23, 42, 0.22)',
    isLightSurface: true,
  },
  claude: {
    background: 'linear-gradient(155deg, #E2875A 0%, #C8693E 100%)',
    shadowColor: 'rgba(217, 119, 87, 0.45)',
  },
  cursor: {
    background: 'linear-gradient(160deg, #1E293B 0%, #090D16 100%)',
    shadowColor: 'rgba(56, 189, 248, 0.35)',
  },
  github_copilot: {
    background: 'linear-gradient(160deg, #24292F 0%, #0D1117 100%)',
    shadowColor: 'rgba(99, 102, 241, 0.36)',
  },
  perplexity: {
    background: 'linear-gradient(155deg, #22B8CF 0%, #107E8C 100%)',
    shadowColor: 'rgba(32, 178, 170, 0.44)',
  },
  midjourney: {
    background: 'linear-gradient(155deg, #334155 0%, #0F172A 100%)',
    shadowColor: 'rgba(148, 163, 184, 0.38)',
  },
  canva: {
    background: 'linear-gradient(145deg, #00C4CC 0%, #5A32FA 100%)',
    shadowColor: 'rgba(0, 196, 204, 0.44)',
  },
  capcut: {
    background: 'linear-gradient(165deg, #FFFFFF 0%, #F1F5F9 100%)',
    shadowColor: 'rgba(15, 23, 42, 0.24)',
    isLightSurface: true,
  },
  adobe: {
    background: 'linear-gradient(155deg, #FF2424 0%, #D90404 100%)',
    shadowColor: 'rgba(255, 0, 0, 0.45)',
  },
  figma: {
    background: 'linear-gradient(160deg, #1E1E24 0%, #111116 100%)',
    shadowColor: 'rgba(162, 89, 255, 0.42)',
  },
  zoom: {
    background: 'linear-gradient(155deg, #3898FF 0%, #1B6FF3 100%)',
    shadowColor: 'rgba(45, 140, 255, 0.45)',
  },
  linkedin: {
    background: 'linear-gradient(155deg, #0E76D8 0%, #0A53A2 100%)',
    shadowColor: 'rgba(10, 102, 194, 0.45)',
  },
  duolingo: {
    background: 'linear-gradient(155deg, #65D90B 0%, #4BB000 100%)',
    shadowColor: 'rgba(88, 204, 2, 0.45)',
  },
  elsa: {
    background: 'linear-gradient(155deg, #38BDF8 0%, #4F46E5 100%)',
    shadowColor: 'rgba(59, 130, 246, 0.44)',
  },
  grammarly: {
    background: 'linear-gradient(155deg, #1FD1A5 0%, #11A683 100%)',
    shadowColor: 'rgba(21, 195, 154, 0.44)',
  },
  discord: {
    background: 'linear-gradient(155deg, #6875F5 0%, #5865F2 100%)',
    shadowColor: 'rgba(88, 101, 242, 0.48)',
  },
  fpt_play: {
    background: 'linear-gradient(155deg, #FF7D2C 0%, #E0530A 100%)',
    shadowColor: 'rgba(243, 111, 33, 0.48)',
  },
  galaxy_play: {
    background: 'linear-gradient(155deg, #18181B 0%, #09090B 100%)',
    shadowColor: 'rgba(245, 158, 11, 0.4)',
  },
  tv360: {
    background: 'linear-gradient(155deg, #FF1A4B 0%, #CC002B 100%)',
    shadowColor: 'rgba(238, 0, 51, 0.45)',
  },
  k_plus: {
    background: 'linear-gradient(155deg, #F43F5E 0%, #BE123C 100%)',
    shadowColor: 'rgba(225, 29, 72, 0.45)',
  },
  disney_plus: {
    background: 'linear-gradient(155deg, #1A4AE8 0%, #0B1F6B 100%)',
    shadowColor: 'rgba(17, 60, 207, 0.48)',
  },
  playstation: {
    background: 'linear-gradient(155deg, #004EC4 0%, #002C7A 100%)',
    shadowColor: 'rgba(0, 55, 145, 0.48)',
  },
  xbox_game_pass: {
    background: 'linear-gradient(155deg, #199419 0%, #0D630D 100%)',
    shadowColor: 'rgba(16, 124, 16, 0.46)',
  },
  grab_unlimited: {
    background: 'linear-gradient(155deg, #00C95A 0%, #009440 100%)',
    shadowColor: 'rgba(0, 177, 79, 0.46)',
  },
  strava: {
    background: 'linear-gradient(155deg, #FF5E14 0%, #DF3E00 100%)',
    shadowColor: 'rgba(252, 76, 2, 0.46)',
  },
  calm: {
    background: 'linear-gradient(155deg, #38BDF8 0%, #2563EB 100%)',
    shadowColor: 'rgba(37, 99, 235, 0.44)',
  },
  gym: {
    background: 'linear-gradient(155deg, #10B981 0%, #059669 100%)',
    shadowColor: 'rgba(16, 185, 129, 0.45)',
  },
};

interface BrandLogoSvgProps {
  brand: BrandKey;
  size: number;
}

export const BrandLogoSvg = memo(function BrandLogoSvg({ brand, size }: BrandLogoSvgProps) {
  const uid = useId();

  switch (brand) {
    case 'youtube':
      return (
        <svg width={size * 1.18} height={size * 1.18} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814Z"
            fill="#FF0000"
          />
          <path d="M9.545 15.568V8.432L15.818 12l-6.273 3.568Z" fill="#FFFFFF" />
        </svg>
      );

    case 'spotify':
      return (
        <svg width={size * 1.14} height={size * 1.14} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.72 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"
            fill="#1ED760"
          />
        </svg>
      );

    case 'netflix':
      return (
        <svg width={size * 1.02} height={size * 1.02} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-nfl`} x1="5" y1="2" x2="9.5" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#B1060F" />
              <stop offset="100%" stopColor="#8F040B" />
            </linearGradient>
            <linearGradient id={`${uid}-nfr`} x1="15" y1="2" x2="19" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#B1060F" />
              <stop offset="100%" stopColor="#8F040B" />
            </linearGradient>
          </defs>
          <path d="M5.4 2.2h4.1v19.4c-1.4-.18-2.75-.3-4.1-.35V2.2Z" fill={`url(#${uid}-nfl)`} />
          <path d="M14.5 2.2h4.1v19.05c-1.35.05-2.7.17-4.1.35V2.2Z" fill={`url(#${uid}-nfr)`} />
          <path d="M5.4 2.2h4.1l9.1 19.05c-1.42-.1-2.8-.13-4.1-.05L5.4 2.2Z" fill="#E50914" />
        </svg>
      );

    case 'chatgpt':
      return (
        <svg width={size * 1.12} height={size * 1.12} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073zM13.26 22.43a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.758a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494zM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.34 7.896a4.485 4.485 0 0 1 2.366-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.896zm16.597 3.855l-5.833-3.387L15.119 7.2a.076.076 0 0 1 .071 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.407-.667zm2.01-3.023l-.141-.085-4.774-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zm-12.64 4.135l-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08-4.778 2.758a.795.795 0 0 0-.393.681zm1.097-2.365l2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'icloud':
      return (
        <svg width={size * 1.24} height={size * 1.24} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-icl`} x1="12" y1="5" x2="12" y2="19" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#5AC8FA" />
              <stop offset="55%" stopColor="#2699FB" />
              <stop offset="100%" stopColor="#007AFF" />
            </linearGradient>
          </defs>
          <path
            d="M18.65 18.6H6.15c-2.57 0-4.65-2.03-4.65-4.54 0-2.16 1.53-3.98 3.6-4.43.24-2.88 2.69-5.13 5.66-5.13 2.53 0 4.68 1.64 5.42 3.91.47-.14.96-.21 1.47-.21 2.71 0 4.85 2.13 4.85 4.82 0 2.97-2.05 5.58-3.85 5.58Z"
            fill={`url(#${uid}-icl)`}
          />
        </svg>
      );

    case 'vieon':
      return (
        <svg width={size * 1.15} height={size * 1.15} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-vie`} x1="3" y1="4" x2="21" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#22E584" />
              <stop offset="100%" stopColor="#00B85C" />
            </linearGradient>
          </defs>
          <path d="M3.2 5.2h4.15l4.65 10.2L16.65 5.2h4.15L13.95 19.4h-3.9L3.2 5.2Z" fill={`url(#${uid}-vie)`} />
          <circle cx="19.3" cy="17.3" r="2.1" fill="#FFFFFF" />
        </svg>
      );

    case 'apple_music':
      return (
        <svg width={size * 1.06} height={size * 1.06} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M19.2 3.4l-9.9 2.02c-.52.11-.85.52-.85 1.05v9.48c0 .5-.35.87-.84.98l-.84.17c-1.56.32-2.67 1.32-2.67 2.66 0 1.45 1.17 2.44 2.75 2.44 1.65 0 2.95-1.08 2.95-2.85V10.1l8.05-1.64v5.79c0 .5-.35.87-.84.98l-.84.17c-1.56.32-2.67 1.32-2.67 2.66 0 1.45 1.17 2.44 2.75 2.44 1.65 0 2.95-1.08 2.95-2.85V4.4c0-.66-.53-1.13-1.15-1Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'apple_tv':
      return (
        <svg width={size * 1.12} height={size * 1.12} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="2.5" y="5" width="19" height="12.5" rx="2.5" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M10.2 8.7 15 11.25l-4.8 2.55V8.7Z" fill="#FFFFFF" />
          <path d="M8.5 20h7" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'apple_fitness':
      return (
        <svg width={size * 1.12} height={size * 1.12} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" stroke="#FFFFFF" strokeWidth="2.4" strokeOpacity="0.4" />
          <path d="M12 3.5a8.5 8.5 0 1 1-7.4 4.3" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="12" cy="12" r="3.4" fill="#FFFFFF" />
        </svg>
      );

    case 'google_one':
      return (
        <svg width={size * 1.06} height={size * 1.06} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M13.7 3.5L8 8.3v4.4l3.5-2.9V20.5h3.7V3.5h-1.5Z" fill="#4285F4" />
          <path d="M8 8.3l3.5 1.5V5.3L8 8.3Z" fill="#EA4335" />
          <path d="M11.5 15.2v5.3h3.7v-5.3h-3.7Z" fill="#34A853" />
          <path d="M8 8.3v4.4l3.5-2.9V8.3H8Z" fill="#FBBC05" />
        </svg>
      );

    case 'onedrive':
      return (
        <svg width={size * 1.2} height={size * 1.2} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M10.1 8.1a5.2 5.2 0 0 1 8.85 2.45l-3.85 2.4-6.9-3.15a5.2 5.2 0 0 1 1.9-1.7Z" fill="#0364B8" />
          <path d="M5.6 10.7a4.2 4.2 0 0 1 4.5-2.6l5 4.85-6.95 4.95H5.5a4 4 0 0 1 .1-7.2Z" fill="#0078D4" />
          <path d="M15.1 12.95 18.95 10.55a3.7 3.7 0 0 1-.45 7.35H12.9l2.2-4.95Z" fill="#1490DF" />
          <path d="M8.15 17.9 15.1 12.95l3.4 4.95H8.15Z" fill="#28A8EA" />
        </svg>
      );

    case 'dropbox':
      return (
        <svg width={size * 1.12} height={size * 1.12} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M7.2 3.5 1.8 7l5.4 3.5L12 7 7.2 3.5Z" fill="#FFFFFF" />
          <path d="M16.8 3.5 12 7l4.8 3.5L22.2 7l-5.4-3.5Z" fill="#FFFFFF" />
          <path d="M1.8 14l5.4 3.5L12 14l-4.8-3.5L1.8 14Z" fill="#FFFFFF" />
          <path d="M16.8 10.5 12 14l4.8 3.5L22.2 14l-5.4-3.5Z" fill="#FFFFFF" />
          <path d="M7.2 18.6 12 21.7l4.8-3.1-4.8-3.1-4.8 3.1Z" fill="#FFFFFF" />
        </svg>
      );

    case 'mega':
      return (
        <svg width={size * 1.08} height={size * 1.08} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4.5 17.5V6.5h3.2L12 12.4l4.3-5.9h3.2v11h-3.1v-6l-4.4 5.7-4.4-5.7v6H4.5Z" fill="#FFFFFF" />
        </svg>
      );

    case 'proton':
      return (
        <svg width={size * 1.12} height={size * 1.12} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M3.5 6.8c0-1.1.9-2 2-2h4.2l2 2h6.8c1.1 0 2 .9 2 2v8.4c0 1.1-.9 2-2 2h-13c-1.1 0-2-.9-2-2V6.8Z" fill="#FFFFFF" fillOpacity="0.92" />
          <path d="M3.5 10.5h17v6.7c0 1.1-.9 2-2 2h-13c-1.1 0-2-.9-2-2v-6.7Z" fill="#DDD6FE" />
        </svg>
      );

    case 'pcloud':
      return (
        <svg width={size * 1.18} height={size * 1.18} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M18.2 18.2H6.5c-2.4 0-4.3-1.9-4.3-4.2 0-2 1.4-3.7 3.3-4.1.3-2.6 2.5-4.7 5.2-4.7 2.4 0 4.4 1.5 5 3.6.4-.1.9-.2 1.4-.2 2.5 0 4.5 2 4.5 4.5 0 2.7-1.9 5.1-3.4 5.1Z" fill="#FFFFFF" />
        </svg>
      );

    case 'backblaze':
      return (
        <svg width={size * 1.08} height={size * 1.08} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12.7 2.8c.4 3.1-1.9 4.7-2.6 7-.5 1.6.1 3.1 1.4 3.8-.3-1.4.4-2.8 1.8-3.8.2 2.1 2.1 3.5 2.1 6.1 0 2.9-2.2 5.3-5.2 5.3-3.1 0-5.4-2.4-5.4-5.6 0-4.1 3.5-7.1 7.9-12.8Z" fill="#FFFFFF" />
        </svg>
      );

    case 'terabox':
      return (
        <svg width={size * 1.14} height={size * 1.14} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3.2 4.5 7.4v9.2L12 20.8l7.5-4.2V7.4L12 3.2Z" stroke="#FFFFFF" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M12 12v8.8M12 12l7.5-4.6M12 12 4.5 7.4" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );

    case 'nordvpn':
      return (
        <svg width={size * 1.16} height={size * 1.16} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M3 17.5 8.8 7.5l3.2 5.1 2.4-3.7L21 17.5h-3.4l-3.2-5.1-2.4 3.6-3.2-5.1-2.4 6.6H3Z" fill="#FFFFFF" />
        </svg>
      );

    case 'notion':
      return (
        <svg width={size * 1.08} height={size * 1.08} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.934zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.14c-.093-.514.28-.887.747-.933z"
            fill="#111111"
          />
        </svg>
      );

    case 'claude':
      return (
        <svg width={size * 1.12} height={size * 1.12} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 2.4l1.65 6.45 5.4-3.9-3.9 5.4L21.6 12l-6.45 1.65 3.9 5.4-5.4-3.9L12 21.6l-1.65-6.45-5.4 3.9 3.9-5.4L2.4 12l6.45-1.65-3.9-5.4 5.4 3.9L12 2.4Z" fill="#FFFFFF" />
        </svg>
      );

    case 'cursor':
      return (
        <svg width={size * 1.08} height={size * 1.08} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 3.5 19.5 11l-6.7 2.2L10.6 20 5 3.5Z" fill="#FFFFFF" />
        </svg>
      );

    case 'github_copilot':
      return (
        <svg width={size * 1.16} height={size * 1.16} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="7.5" width="18" height="10" rx="5" stroke="#FFFFFF" strokeWidth="2.1" />
          <circle cx="9" cy="12.5" r="1.7" fill="#FFFFFF" />
          <circle cx="15" cy="12.5" r="1.7" fill="#FFFFFF" />
          <path d="M7.5 7.5C8.5 5.3 10.1 4.4 12 4.4s3.5.9 4.5 3.1" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'perplexity':
      return (
        <svg width={size * 1.12} height={size * 1.12} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3v18M4.5 8.5h15M6.5 4.8 12 9.5l5.5-4.7M6.5 19.2 12 14.5l5.5 4.7" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'midjourney':
      return (
        <svg width={size * 1.14} height={size * 1.14} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 17.5c4.2-1.8 9.8-1.8 14 0" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <path d="M7.5 15.5c1.2-4.6 3.8-8.2 7.5-10.5-1 4-1 7.2 0 10.5M14.5 8c2.2 1.8 3.5 4.3 4 7.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'canva':
      return (
        <svg width={size * 1.14} height={size * 1.14} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M16.8 8.3A6.4 6.4 0 1 0 17.2 15.5" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'capcut':
      return (
        <svg width={size * 1.14} height={size * 1.14} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4.5 7.5 19.5 16.5M19.5 7.5 4.5 16.5" stroke="#111827" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="4" y="6" width="10.5" height="12" rx="2.2" stroke="#111827" strokeWidth="2.1" />
        </svg>
      );

    case 'adobe':
      return (
        <svg width={size * 1.1} height={size * 1.1} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M14.5 4H20v16L14.5 4ZM9.5 4H4v16L9.5 4ZM12 10l3.4 10h-2.5l-1-3.1H9.7L12 10Z" fill="#FFFFFF" />
        </svg>
      );

    case 'figma':
      return (
        <svg width={size * 1.05} height={size * 1.05} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M8.5 3h3.5v6H8.5a3 3 0 0 1 0-6Z" fill="#F24E1E" />
          <path d="M12 3h3.5a3 3 0 0 1 0 6H12V3Z" fill="#FF7262" />
          <path d="M12 9h3.5a3 3 0 1 1 0 6H12V9Z" fill="#1ABCFE" />
          <path d="M8.5 9H12v6H8.5a3 3 0 1 1 0-6Z" fill="#A259FF" />
          <path d="M8.5 15H12v3a3 3 0 1 1-3.5-3Z" fill="#0ACF83" />
        </svg>
      );

    case 'zoom':
      return (
        <svg width={size * 1.16} height={size * 1.16} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="7" width="12.5" height="10" rx="2.6" fill="#FFFFFF" />
          <path d="M16.5 10.2 21 7.6v8.8l-4.5-2.6v-3.6Z" fill="#FFFFFF" />
        </svg>
      );

    case 'linkedin':
      return (
        <svg width={size * 1.06} height={size * 1.06} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="6.8" cy="6.8" r="1.8" fill="#FFFFFF" />
          <rect x="5.2" y="10" width="3.2" height="9" rx="0.6" fill="#FFFFFF" />
          <path d="M10.8 10h3v1.3c.6-.9 1.6-1.5 2.9-1.5 2.3 0 3.5 1.4 3.5 4V19H17v-4.6c0-1.3-.5-2-1.6-2-1.1 0-1.6.7-1.6 2V19h-3v-9Z" fill="#FFFFFF" />
        </svg>
      );

    case 'duolingo':
      return (
        <svg width={size * 1.16} height={size * 1.16} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="8.6" cy="11" r="3.4" fill="#FFFFFF" />
          <circle cx="15.4" cy="11" r="3.4" fill="#FFFFFF" />
          <circle cx="8.6" cy="11" r="1.4" fill="#1F2937" />
          <circle cx="15.4" cy="11" r="1.4" fill="#1F2937" />
          <path d="M10.3 15.2 12 17.6l1.7-2.4h-3.4Z" fill="#FACC15" />
        </svg>
      );

    case 'elsa':
      return (
        <svg width={size * 1.12} height={size * 1.12} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 12h2.2l1.8-5 2.6 10 2.2-7 1.4 2H18" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'grammarly':
      return (
        <svg width={size * 1.1} height={size * 1.1} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M17.8 9.2A6.6 6.6 0 1 0 18.5 13h-5.2" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="m16 10.6 2.5 2.4-2.5 2.4" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'discord':
      return (
        <svg width={size * 1.12} height={size * 1.12} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'fpt_play':
      return (
        <svg width={size * 1.14} height={size * 1.14} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M7.5 5.2 19 12 7.5 18.8V5.2Z" fill="#FFFFFF" />
        </svg>
      );

    case 'galaxy_play':
      return (
        <svg width={size * 1.14} height={size * 1.14} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M17.5 8.5A6.8 6.8 0 1 0 18.6 13H12.5" stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M14.5 10.5 18.5 13l-4 2.5v-5Z" fill="#FFFFFF" />
        </svg>
      );

    case 'tv360':
      return (
        <svg width={size * 1.16} height={size * 1.16} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="7.5" stroke="#FFFFFF" strokeWidth="2.2" />
          <path d="M10 8.8 15.4 12 10 15.2V8.8Z" fill="#FFFFFF" />
        </svg>
      );

    case 'k_plus':
      return (
        <svg width={size * 1.14} height={size * 1.14} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 6v12M5 12l5.5-6M7.6 10.8 11 18" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16.5 9v6M13.5 12h6" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'disney_plus':
      return (
        <svg width={size * 1.16} height={size * 1.16} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4.5 11.5c3.5-5 11.5-5.5 15-1" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
          <path d="M7.5 10.5v7.5h3.2c2.5 0 4.3-1.6 4.3-3.8s-1.8-3.7-4.3-3.7H7.5Z" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M18.2 13v4.4M16 15.2h4.4" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'playstation':
      return (
        <svg width={size * 1.16} height={size * 1.16} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M10.2 4.5v14.8M10.2 5.4l4.8 1.6c1.6.5 2.4 1.6 2.4 3s-.8 2.2-2.4 1.9l-2.6-.7" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4.2 16.8c2-.8 4.4-1.2 6.8-.9m3.2.7c2.1.4 4.2.1 5.8-.7" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'xbox_game_pass':
      return (
        <svg width={size * 1.14} height={size * 1.14} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M7.2 7.5c3.2 2.2 6.4 5.4 9.6 9.6M16.8 7.5c-3.2 2.2-6.4 5.4-9.6 9.6" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );

    case 'grab_unlimited':
      return (
        <svg width={size * 1.12} height={size * 1.12} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M17.6 9A6.6 6.6 0 1 0 18.2 13H12.5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M18.2 13v4.5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'strava':
      return (
        <svg width={size * 1.14} height={size * 1.14} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M10.6 4.2 5.2 14.4h3.2l2.2-4.2 2.2 4.2h3.2L10.6 4.2Z" fill="#FFFFFF" />
          <path d="M14.8 14.4 12.6 10.2h-2.5l4.7 9.4 4.4-9.4h-2.4l-2 4.2Z" fill="#FFFFFF" fillOpacity="0.65" />
        </svg>
      );

    case 'calm':
      return (
        <svg width={size * 1.14} height={size * 1.14} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4.5 14.5c2.5-2.2 5-2.2 7.5 0s5 2.2 7.5 0M6.5 9.8c2-1.8 3.8-1.8 5.5 0s3.5 1.8 5.5 0" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" />
        </svg>
      );

    case 'gym':
      return (
        <svg width={size * 1.12} height={size * 1.12} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="2.2" y="8.5" width="2.5" height="7" rx="1.1" fill="#FFFFFF" />
          <rect x="5.4" y="6.2" width="2.8" height="11.6" rx="1.2" fill="#FFFFFF" />
          <rect x="8.2" y="10.7" width="7.6" height="2.6" rx="1" fill="#FFFFFF" />
          <rect x="15.8" y="6.2" width="2.8" height="11.6" rx="1.2" fill="#FFFFFF" />
          <rect x="19.3" y="8.5" width="2.5" height="7" rx="1.1" fill="#FFFFFF" />
        </svg>
      );
  }
});
