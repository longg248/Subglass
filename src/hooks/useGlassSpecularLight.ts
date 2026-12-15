import { useEffect } from 'react';

const GLASS_SELECTOR = '.glass-surface, .glass-hero, .glass-pill, .glass-fab';

/**
 * Tracks pointer movement over Liquid Glass surfaces and updates CSS custom properties
 * (--specular-x, --specular-y) with cached DOMRect reads to avoid layout thrashing.
 */
export function useGlassSpecularLight() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let activeEl: HTMLElement | null = null;
    let cachedRect: DOMRect | null = null;
    let lastX = -9999;
    let lastY = -9999;
    let rafId = 0;
    let pendingEvent: PointerEvent | null = null;

    const clearActive = () => {
      if (activeEl) {
        activeEl.removeAttribute('data-specular-active');
        activeEl = null;
      }
      cachedRect = null;
      lastX = -9999;
      lastY = -9999;
    };

    const invalidateRect = () => {
      cachedRect = null;
    };

    const applyHighlight = () => {
      rafId = 0;
      const event = pendingEvent;
      pendingEvent = null;
      if (!event) return;

      const target = event.target instanceof Element ? event.target : null;
      const glassEl = target?.closest<HTMLElement>(GLASS_SELECTOR) ?? null;

      if (activeEl && activeEl !== glassEl) {
        activeEl.removeAttribute('data-specular-active');
        cachedRect = null;
        lastX = -9999;
        lastY = -9999;
      }

      if (!glassEl) {
        activeEl = null;
        cachedRect = null;
        return;
      }

      if (glassEl !== activeEl || !cachedRect) {
        cachedRect = glassEl.getBoundingClientRect();
      }

      const x = Math.round(event.clientX - cachedRect.left);
      const y = Math.round(event.clientY - cachedRect.top);

      if (glassEl !== activeEl) {
        glassEl.setAttribute('data-specular-active', 'true');
        activeEl = glassEl;
      }

      // Skip redundant style mutations when pointer moved less than 2px
      if (Math.abs(x - lastX) >= 2 || Math.abs(y - lastY) >= 2) {
        glassEl.style.setProperty('--specular-x', `${x}px`);
        glassEl.style.setProperty('--specular-y', `${y}px`);
        lastX = x;
        lastY = y;
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      pendingEvent = event;
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyHighlight);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', clearActive, { passive: true });
    window.addEventListener('scroll', invalidateRect, { passive: true, capture: true });
    window.addEventListener('resize', invalidateRect, { passive: true });
    window.addEventListener('blur', clearActive);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      clearActive();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', clearActive);
      window.removeEventListener('scroll', invalidateRect, true);
      window.removeEventListener('resize', invalidateRect);
      window.removeEventListener('blur', clearActive);
    };
  }, []);
}
