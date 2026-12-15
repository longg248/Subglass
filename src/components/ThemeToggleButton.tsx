import { memo } from 'react';
import { Moon, Sun } from 'lucide-react';
import type { GlassTheme } from '../types/subscription';

interface ThemeToggleButtonProps {
  theme: GlassTheme;
  onToggle: () => void;
  showLabel?: boolean;
}

export const ThemeToggleButton = memo(function ThemeToggleButton({
  theme,
  onToggle,
  showLabel = false,
}: ThemeToggleButtonProps) {
  const isLight = theme === 'light';

  return (
    <button
      type="button"
      data-sound="toggle"
      onClick={onToggle}
      data-testid="theme-toggle-btn"
      aria-pressed={isLight}
      aria-label={
        isLight
          ? 'Chuyển sang nền Tối (Dark Glass)'
          : 'Chuyển sang nền Sáng (Light Glass)'
      }
      title={isLight ? 'Dark Glass' : 'Light Glass'}
      className={`glass-surface spring-press inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full text-xs font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
        showLabel ? 'px-3.5 text-white/90' : 'h-10 w-10 text-white/80 hover:text-white'
      }`}
    >
      {isLight ? (
        <Moon size={15} aria-hidden="true" className="text-indigo-200" />
      ) : (
        <Sun size={15} aria-hidden="true" className="text-amber-300" />
      )}
      {showLabel && <span>{isLight ? 'Dark Glass' : 'Light Glass'}</span>}
    </button>
  );
});
