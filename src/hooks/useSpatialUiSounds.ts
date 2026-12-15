import { useEffect } from 'react';
import {
  playSpatialSound,
  resolveElementSoundKind,
  setSpatialSoundEnabled,
} from '../utils/spatialSound';

const INTERACTIVE_SOUND_SELECTOR = 'button, [role="tab"], [data-sound]';

/**
 * Global zero-overhead delegated spatial audio hook.
 * Listens once on document click and plays refined Apple-style spatial click/pop/tab
 * sounds panned smoothly to the clicked control's horizontal position.
 */
export function useSpatialUiSounds(enabled: boolean): void {
  useEffect(() => {
    setSpatialSoundEnabled(enabled);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const control = target.closest<HTMLElement>(INTERACTIVE_SOUND_SELECTOR);
      if (!control) return;

      if (
        (control instanceof HTMLButtonElement && control.disabled) ||
        control.getAttribute('aria-disabled') === 'true'
      ) {
        return;
      }

      const kind = resolveElementSoundKind({
        dataSound: control.getAttribute('data-sound'),
        role: control.getAttribute('role'),
        hasAriaPressed: control.hasAttribute('aria-pressed'),
        isFab: control.classList.contains('glass-fab'),
      });

      if (!kind) return;

      // Prefer actual pointer X, falling back to element center (e.g. keyboard Enter/Space activation)
      let clientX = event.clientX;
      if (clientX === 0 && event.clientY === 0) {
        const rect = control.getBoundingClientRect();
        clientX = rect.left + rect.width / 2;
      }

      const ariaPressed = control.getAttribute('aria-pressed');
      const positive = ariaPressed !== null ? ariaPressed !== 'true' : true;

      playSpatialSound(kind, {
        clientX,
        viewportWidth: window.innerWidth,
        positive,
      });
    };

    document.addEventListener('click', handleClick, { capture: true, passive: true });
    return () => {
      document.removeEventListener('click', handleClick, { capture: true });
    };
  }, [enabled]);
}
