import React, { useEffect, useRef, useState } from 'react';
import { triggerHaptic } from '../../utils/haptics';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, select, textarea, .ant-btn, .ant-select, .rn-interactive';

export function InteractiveFX() {
  const layerRef = useRef(null);
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const [isPointerFine, setIsPointerFine] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    setIsPointerFine(mq.matches);
    const onChange = (e) => setIsPointerFine(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Zero-rerender 60fps spring cursor on desktop
  useEffect(() => {
    if (!isPointerFine) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let rafId = null;
    let isHovering = false;
    let isPressed = false;
    let visible = false;

    const dot = dotRef.current;
    const ring = ringRef.current;

    const syncClasses = () => {
      if (!ring || !dot) return;
      ring.classList.toggle('is-hovering', isHovering);
      ring.classList.toggle('is-pressed', isPressed);
      dot.classList.toggle('is-pressed', isPressed);
      ring.classList.toggle('is-visible', visible);
      dot.classList.toggle('is-visible', visible);
    };

    const onMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        visible = true;
        ringX = mouseX;
        ringY = mouseY;
      }
      isHovering = Boolean(e.target?.closest?.(INTERACTIVE_SELECTOR));
      syncClasses();
    };

    const onDown = () => {
      isPressed = true;
      syncClasses();
    };

    const onUp = () => {
      isPressed = false;
      syncClasses();
    };

    const onLeave = () => {
      visible = false;
      syncClasses();
    };

    const animate = () => {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;

      if (dot) {
        dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }
      if (ring) {
        ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }
      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('mouseleave', onLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isPointerFine]);

  // Direct-DOM golden tap ripple (zero React state re-renders = zero flicker)
  useEffect(() => {
    const onPointerDown = (e) => {
      const layer = layerRef.current;
      if (layer) {
        const ripple = document.createElement('span');
        ripple.className = 'rn-tap-ripple';
        ripple.style.left = `${e.clientX}px`;
        ripple.style.top = `${e.clientY}px`;
        layer.appendChild(ripple);
        ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
        window.setTimeout(() => ripple.remove(), 700);
      }

      if (e.target?.closest?.(INTERACTIVE_SELECTOR)) {
        triggerHaptic('soft');
      }
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  return (
    <div ref={layerRef} className="rn-fx-layer" aria-hidden="true">
      {isPointerFine && (
        <>
          <div ref={ringRef} className="rn-cursor-ring" />
          <div ref={dotRef} className="rn-cursor-dot" />
        </>
      )}
    </div>
  );
}
