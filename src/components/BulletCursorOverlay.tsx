import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

interface FireBurst {
  id: number;
  x: number;
  y: number;
}

interface BulletCursorOverlayProps {
  reducedMotion?: boolean;
}

export function BulletCursorOverlay({ reducedMotion = false }: BulletCursorOverlayProps) {
  const [finePointer, setFinePointer] = useState(false);
  const [visible, setVisible] = useState(false);
  const [recoiling, setRecoiling] = useState(false);
  const [bursts, setBursts] = useState<FireBurst[]>([]);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const visibleRef = useRef(false);
  const recoilTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(pointer: fine)');
    const sync = () => {
      const ok = mq.matches;
      setFinePointer(ok);
      document.documentElement.classList.toggle('bullet-cursor-enabled', ok);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => {
      mq.removeEventListener('change', sync);
      document.documentElement.classList.remove('bullet-cursor-enabled');
    };
  }, []);

  useEffect(() => {
    if (!finePointer) return;

    const onPointerMove = (e: PointerEvent) => {
      if (!visibleRef.current) {
        visibleRef.current = true;
        setVisible(true);
      }
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!visibleRef.current) {
        visibleRef.current = true;
        setVisible(true);
      }
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }
      setRecoiling(true);
      if (recoilTimerRef.current) window.clearTimeout(recoilTimerRef.current);
      recoilTimerRef.current = window.setTimeout(() => setRecoiling(false), 140);

      const id = Date.now() + Math.random();
      setBursts((prev) => [...prev.slice(-3), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 340);
    };

    const onMouseLeave = () => {
      visibleRef.current = false;
      setVisible(false);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('mouseleave', onMouseLeave);
      if (recoilTimerRef.current) window.clearTimeout(recoilTimerRef.current);
    };
  }, [finePointer]);

  if (!finePointer) return null;

  const sparkAngles = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      {/* Click "Fire" Muzzle & Ember Sparks */}
      {bursts.map((b) => (
        <div
          key={b.id}
          style={{ left: b.x, top: b.y }}
          className="absolute -translate-x-1/2 -translate-y-1/2"
        >
          <motion.div
            initial={{ scale: 0.3, opacity: 0.95 }}
            animate={{ scale: 2.35, opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.1 : 0.3, ease: 'easeOut' }}
            className="h-12 w-12 rounded-full border-2 border-amber-300"
          />

          <motion.div
            initial={{ scale: 0.35, opacity: 1 }}
            animate={{ scale: 1.7, opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.08 : 0.24, ease: 'easeOut' }}
            className="absolute inset-0 m-auto h-8 w-8 rounded-full bg-[radial-gradient(circle,#FFFFFF_0%,#FDE047_35%,#F97316_68%,#DC2626_90%,transparent_100%)]"
          />

          {!reducedMotion &&
            sparkAngles.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <motion.span
                  key={deg}
                  initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  animate={{
                    x: Math.cos(rad) * 34,
                    y: Math.sin(rad) * 34,
                    scale: 0.2,
                    opacity: 0,
                  }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  style={{ rotate: `${deg}deg` }}
                  className="absolute left-1/2 top-1/2 h-1 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-amber-200 via-orange-400 to-rose-600"
                />
              );
            })}
        </div>
      ))}

      {/* Rotating Sniper Aim Reticle Cursor (hotspot centered at 0,0) */}
      <div
        ref={cursorRef}
        style={{
          opacity: visible ? 1 : 0,
          transform: 'translate3d(-120px, -120px, 0)',
        }}
        className="fixed left-0 top-0 will-change-transform"
      >
        <div
          className={`-translate-x-1/2 -translate-y-1/2 transition-transform duration-100 ${
            recoiling ? 'scale-125' : 'scale-100'
          }`}
        >
          <svg
            width="58"
            height="58"
            viewBox="0 0 64 64"
            className="drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]"
          >
            {/* Outer Rotating Scope Ring & Corner Brackets */}
            <g
              className={
                reducedMotion
                  ? ''
                  : 'origin-[32px_32px] animate-[spin_7s_linear_infinite]'
              }
            >
              <circle
                cx="32"
                cy="32"
                r="25"
                fill="none"
                stroke="#FDE68A"
                strokeWidth="2"
                strokeDasharray="16 8 6 8"
              />
              <path d="M12 20 L12 12 L20 12" fill="none" stroke="#F43F5E" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M44 12 L52 12 L52 20" fill="none" stroke="#F43F5E" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M52 44 L52 52 L44 52" fill="none" stroke="#F43F5E" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M20 52 L12 52 L12 44" fill="none" stroke="#F43F5E" strokeWidth="2.4" strokeLinecap="round" />
            </g>

            {/* Counter-Rotating Inner Rangefinder Ring */}
            <g
              className={
                reducedMotion
                  ? ''
                  : 'origin-[32px_32px] animate-[spin_4.5s_linear_infinite_reverse]'
              }
            >
              <circle
                cx="32"
                cy="32"
                r="14"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1.6"
                strokeDasharray="9 5"
              />
            </g>

            {/* Crisp Fixed Sniper Crosshairs & Mil-Dots */}
            <line x1="32" y1="3" x2="32" y2="22" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <line x1="32" y1="42" x2="32" y2="61" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <line x1="3" y1="32" x2="22" y2="32" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <line x1="42" y1="32" x2="61" y2="32" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />

            {/* Precision Center Target Dot */}
            <circle cx="32" cy="32" r="3.2" fill="#E11D48" stroke="#FFFFFF" strokeWidth="1.4" />
          </svg>
        </div>
      </div>
    </div>
  );
}
