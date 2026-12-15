import { memo } from 'react';
import { Cloud, Cpu, Dumbbell, Film } from 'lucide-react';
import type { CategoryId } from '../types/subscription';
import { resolveBrandKey } from '../utils/brandMatch';
import { BRAND_STYLES, BrandLogoSvg } from './BrandLogos';

interface ServiceBadgeProps {
  name: string;
  accentColor: string;
  category: CategoryId;
  presetKey?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export const ServiceBadge = memo(function ServiceBadge({
  name,
  accentColor,
  category,
  presetKey,
  size = 'md',
}: ServiceBadgeProps) {
  const brand = resolveBrandKey(name, presetKey);
  const brandStyle = brand ? BRAND_STYLES[brand] : null;

  const sizeClass =
    size === 'xs'
      ? 'h-5 w-5 rounded-[6px] text-[9px]'
      : size === 'sm'
        ? 'h-9 w-9 rounded-[12px] text-xs'
        : size === 'lg'
          ? 'h-12 w-12 rounded-[16px] text-base'
          : 'h-11 w-11 rounded-[14px] text-sm';

  const iconSize = size === 'xs' ? 12 : size === 'sm' ? 18 : size === 'lg' ? 24 : 21;

  const renderFallbackGlyph = () => {
    const initials = name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
    if (initials) {
      return <span className="font-semibold tracking-tight text-white">{initials}</span>;
    }
    if (category === 'work_ai') return <Cpu size={iconSize} className="text-white" />;
    if (category === 'storage') return <Cloud size={iconSize} className="text-white" />;
    if (category === 'health') return <Dumbbell size={iconSize} className="text-white" />;
    return <Film size={iconSize} className="text-white" />;
  };

  const borderClass = brandStyle?.isLightSurface
    ? 'border-white/60 border-t-white/90 border-l-white/75'
    : 'border-white/20 border-t-white/45 border-l-white/30';

  return (
    <div
      aria-hidden="true"
      className={`relative flex shrink-0 items-center justify-center overflow-hidden border ${borderClass} ${sizeClass}`}
      style={{
        background: brandStyle
          ? brandStyle.background
          : `linear-gradient(145deg, ${accentColor}cc 0%, ${accentColor}55 100%)`,
        boxShadow: brandStyle
          ? `inset 0 1px 1px rgba(255,255,255,${brandStyle.isLightSurface ? 0.85 : 0.32}), 0 8px 20px -6px ${brandStyle.shadowColor}`
          : `inset 0 1px 1px rgba(255,255,255,0.45), 0 8px 20px -6px ${accentColor}75`,
      }}
    >
      {/* Subtle top specular reflection */}
      <span
        className="pointer-events-none absolute inset-x-1 top-0.5 h-1/3 rounded-full opacity-25"
        style={{
          background: 'linear-gradient(180deg, rgba(255,255,255,0.7) 0%, transparent 100%)',
        }}
      />
      <span
        data-keep-white="true"
        className="relative z-10 flex items-center justify-center"
      >
        {brand ? <BrandLogoSvg brand={brand} size={iconSize} /> : renderFallbackGlyph()}
      </span>
    </div>
  );
});
