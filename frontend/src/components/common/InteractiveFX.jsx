import React, { useEffect, useRef, useState } from 'react';
import { triggerHaptic } from '../../utils/haptics';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, select, textarea, .ant-btn, .ant-select, .ant-card, .rn-interactive';

export function InteractiveFX() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const [isPointerFine, setIsPointerFine] = useState(false);
  const [ripples, setRipples] = useState([]);

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    setIsPointerFine(mq.matches);
    const onChange = (e) => setIsPointerFine(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Smooth spring custom cursor on desktop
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

    const updateClasses = () => {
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
      const target = e.target?.closest?.(INTERACTIVE_SELECTOR);
      isHovering = Boolean(target);
      updateClasses();
    };

    const onDown = () => {
      isPressed = true;
      updateClasses();
    };

    const onUp = () => {
      isPressed = false;
      updateClasses();
    };

    const onLeave = () => {
      visible = false;
      updateClasses();
    };

    const animate = () => {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;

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

  // Global tap ripple burst + gentle haptic feedback on interactive taps
  useEffect(() => {
    const onPointerDown = (e) => {
      const id = Date.now() + Math.random();
      const x = e.clientX;
      const y = e.clientY;
      setRipples((prev) => [...prev.slice(-5), { id, x, y }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 620);

      if (e.target?.closest?.(INTERACTIVE_SELECTOR)) {
        triggerHaptic('soft');
      }
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  // Gentle scroll reveal for sections (only transforms smoothly)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('rn-revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );

    const bind = () => {
      document.querySelectorAll('main section:not(.rn-reveal)').forEach((el, idx) => {
        if (idx === 0) return; // keep hero instant
        el.classList.add('rn-reveal');
        obs.observe(el);
      });
    };

    bind();
    const timer = window.setTimeout(bind, 700);
    return () => {
      window.clearTimeout(timer);
      obs.disconnect();
    };
  }, []);

  return (
    <div className="rn-fx-layer" aria-hidden="true">
      {isPointerFine && (
        <>
          <div ref={ringRef} className="rn-cursor-ring" />
          <div ref={dotRef} className="rn-cursor-dot" />
        </>
      )}

      {ripples.map((r) => (
        <span
          key={r.id}
          className="rn-tap-ripple"
          style={{ left: `${r.x}px`, top: `${r.y}px` }}
        />
      ))}
    </div>
  );
}
