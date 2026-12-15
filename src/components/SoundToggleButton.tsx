import { memo } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface SoundToggleButtonProps {
  enabled: boolean;
  onToggle: (clientX?: number) => void;
}

export const SoundToggleButton = memo(function SoundToggleButton({
  enabled,
  onToggle,
}: SoundToggleButtonProps) {
  return (
    <button
      type="button"
      data-sound="none"
      data-testid="sound-toggle-btn"
      aria-pressed={enabled}
      aria-label={enabled ? 'Tắt âm thanh tương tác' : 'Bật âm thanh tương tác'}
      title={enabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt'}
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        onToggle(e.clientX || rect.left + rect.width / 2);
      }}
      className={`glass-surface spring-press inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
        enabled ? 'text-indigo-200 hover:text-white' : 'text-white/45 hover:text-white/80'
      }`}
    >
      {enabled ? (
        <Volume2 size={15} aria-hidden="true" />
      ) : (
        <VolumeX size={15} aria-hidden="true" />
      )}
    </button>
  );
});
