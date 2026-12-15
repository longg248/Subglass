import { memo } from 'react';
import type { GlassTheme } from '../types/subscription';

interface AmbientBackgroundProps {
  theme: GlassTheme;
}

export const AmbientBackground = memo(function AmbientBackground({
  theme,
}: AmbientBackgroundProps) {
  const isLight = theme === 'light';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-300 ${
        isLight ? 'bg-[#EAF0FB]' : 'bg-[#060918]'
      }`}
      style={{ contain: 'strict' }}
    >
      {/* Ambient mesh gradient base */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background: isLight
            ? 'radial-gradient(ellipse 90% 65% at 50% 0%, rgba(129, 140, 248, 0.28), transparent 64%), radial-gradient(ellipse 75% 60% at 15% 28%, rgba(192, 132, 252, 0.25), transparent 60%), radial-gradient(ellipse 75% 60% at 85% 32%, rgba(56, 189, 248, 0.25), transparent 58%), radial-gradient(ellipse 80% 65% at 50% 96%, rgba(45, 212, 191, 0.2), transparent 60%)'
            : 'radial-gradient(ellipse 90% 65% at 50% 0%, rgba(79, 70, 229, 0.36), transparent 62%), radial-gradient(ellipse 75% 60% at 15% 28%, rgba(109, 40, 217, 0.34), transparent 60%), radial-gradient(ellipse 75% 60% at 85% 32%, rgba(14, 165, 233, 0.24), transparent 58%), radial-gradient(ellipse 80% 65% at 50% 96%, rgba(6, 182, 212, 0.24), transparent 60%)',
        }}
      />

      {/* GPU-composited feathered radial orbs (avoids expensive 115px Gaussian filter passes) */}
      <div
        className="animate-orb-slow absolute top-[-14%] left-[2%] h-[620px] w-[620px] rounded-full will-change-transform"
        style={{
          background: isLight
            ? 'radial-gradient(circle, rgba(129, 140, 248, 0.34) 0%, rgba(165, 180, 252, 0.16) 38%, rgba(165, 180, 252, 0.04) 60%, transparent 72%)'
            : 'radial-gradient(circle, rgba(99, 102, 241, 0.44) 0%, rgba(67, 56, 202, 0.2) 38%, rgba(67, 56, 202, 0.05) 60%, transparent 72%)',
        }}
      />
      <div
        className="animate-orb-reverse absolute top-[12%] right-[0%] h-[580px] w-[580px] rounded-full will-change-transform"
        style={{
          background: isLight
            ? 'radial-gradient(circle, rgba(192, 132, 252, 0.3) 0%, rgba(244, 114, 182, 0.14) 38%, rgba(244, 114, 182, 0.03) 60%, transparent 72%)'
            : 'radial-gradient(circle, rgba(147, 51, 234, 0.36) 0%, rgba(109, 40, 217, 0.16) 38%, rgba(109, 40, 217, 0.04) 60%, transparent 72%)',
        }}
      />
      <div
        className="animate-orb-slow absolute bottom-[-4%] left-[22%] h-[560px] w-[560px] rounded-full will-change-transform"
        style={{
          background: isLight
            ? 'radial-gradient(circle, rgba(56, 189, 248, 0.28) 0%, rgba(45, 212, 191, 0.14) 38%, rgba(45, 212, 191, 0.03) 60%, transparent 72%)'
            : 'radial-gradient(circle, rgba(34, 211, 238, 0.28) 0%, rgba(14, 165, 233, 0.13) 38%, rgba(14, 165, 233, 0.03) 60%, transparent 72%)',
        }}
      />

      {/* Gentle outer vignette */}
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? 'radial-gradient(circle at 50% 44%, transparent 48%, rgba(148, 163, 184, 0.16) 100%)'
            : 'radial-gradient(circle at 50% 44%, transparent 42%, rgba(4, 6, 18, 0.62) 100%)',
        }}
      />
    </div>
  );
});
