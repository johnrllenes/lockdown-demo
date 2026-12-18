import { useMemo } from 'react';
import { motion } from 'motion/react';

interface GlassShatterOverlayProps {
  impactX: number; // 0..100 vw%
  impactY: number; // 0..100 vh%
  reducedMotion?: boolean;
  zIndexClass?: string;
  fullScreenShatter?: boolean;
}

interface ShardDef {
  id: string;
  clipPath: string;
  dx: number;
  dy: number;
  rot: number;
  delay: number;
  bg: string;
}

export function GlassShatterOverlay({
  impactX,
  impactY,
  reducedMotion = false,
  zIndexClass = 'z-50',
  fullScreenShatter = false,
}: GlassShatterOverlayProps) {
  const { shards, cracks, rings, splinters } = useMemo(() => {
    const spokeAngles = fullScreenShatter
      ? [0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 320, 340]
      : [10, 42, 76, 112, 148, 184, 220, 256, 292, 328];
    const ringRadii = fullScreenShatter ? [0, 10, 22, 40, 66, 98] : [0, 14, 34, 72];

    const list: ShardDef[] = [];
    const fills = fullScreenShatter
      ? [
          'rgba(255, 255, 255, 0.72)',
          'rgba(224, 242, 254, 0.56)',
          'rgba(254, 249, 195, 0.44)',
          'rgba(248, 250, 252, 0.62)',
        ]
      : [
          'rgba(255, 255, 255, 0.34)',
          'rgba(224, 242, 254, 0.28)',
          'rgba(254, 240, 138, 0.22)',
          'rgba(253, 186, 116, 0.22)',
        ];

    const ptAt = (deg: number, radius: number, jitterSeed: number) => {
      const jitterR = radius === 0 ? 0 : ((jitterSeed % 5) - 2) * (radius * 0.05);
      const rad = (deg * Math.PI) / 180;
      const rr = Math.max(0, radius + jitterR);
      return {
        x: impactX + Math.cos(rad) * rr,
        y: impactY + Math.sin(rad) * rr,
      };
    };

    for (let rIdx = 0; rIdx < ringRadii.length - 1; rIdx++) {
      const rInner = ringRadii[rIdx];
      const rOuter = ringRadii[rIdx + 1];

      for (let sIdx = 0; sIdx < spokeAngles.length; sIdx++) {
        const a0 = spokeAngles[sIdx];
        const a1 = spokeAngles[(sIdx + 1) % spokeAngles.length];
        const midAngle = a1 > a0 ? (a0 + a1) / 2 : ((a0 + a1 + 360) / 2) % 360;
        const rad = (midAngle * Math.PI) / 180;
        const nx = Math.cos(rad);
        const ny = Math.sin(rad);

        const seed = rIdx * 17 + sIdx * 13;
        const p1 = ptAt(a0, rOuter, seed + 1);
        const p2 = ptAt(a1, rOuter, seed + 3);
        const force = (fullScreenShatter ? 410 : 260) - rIdx * 36 + (seed % 5) * 28;
        const gravityDrop = (fullScreenShatter ? 155 : 95) + rIdx * 72;
        const delay = rIdx * 0.018 + (sIdx % 3) * 0.008;

        if (rInner === 0) {
          list.push({
            id: `w-${rIdx}-${sIdx}`,
            clipPath: `polygon(${impactX.toFixed(1)}% ${impactY.toFixed(1)}%, ${p1.x.toFixed(1)}% ${p1.y.toFixed(1)}%, ${p2.x.toFixed(1)}% ${p2.y.toFixed(1)}%)`,
            dx: nx * force,
            dy: ny * force + gravityDrop * 0.6,
            rot: (sIdx % 2 === 0 ? 1 : -1) * (36 + (seed % 46)),
            delay,
            bg: fills[seed % fills.length],
          });
        } else {
          const p0a = ptAt(a0, rInner, seed + 5);
          const p0b = ptAt(a1, rInner, seed + 7);
          list.push({
            id: `q-${rIdx}-${sIdx}`,
            clipPath: `polygon(${p0a.x.toFixed(1)}% ${p0a.y.toFixed(1)}%, ${p1.x.toFixed(1)}% ${p1.y.toFixed(1)}%, ${p2.x.toFixed(1)}% ${p2.y.toFixed(1)}%, ${p0b.x.toFixed(1)}% ${p0b.y.toFixed(1)}%)`,
            dx: nx * force,
            dy: ny * force + gravityDrop,
            rot: (sIdx % 2 === 0 ? -1 : 1) * (28 + (seed % 38)),
            delay,
            bg: fills[seed % fills.length],
          });
        }
      }
    }

    const generatedCracks = spokeAngles.map((deg, i) => {
      const d1 = ptAt(deg, 11, i + 1);
      const d2 = ptAt(deg + (i % 2 === 0 ? 4 : -4), 32, i + 4);
      const d3 = ptAt(deg + (i % 3 === 0 ? -3 : 3), fullScreenShatter ? 130 : 95, i + 7);
      return `M ${impactX.toFixed(1)} ${impactY.toFixed(1)} L ${d1.x.toFixed(1)} ${d1.y.toFixed(1)} L ${d2.x.toFixed(1)} ${d2.y.toFixed(1)} L ${d3.x.toFixed(1)} ${d3.y.toFixed(1)}`;
    });

    const makeWebRing = (radius: number, seedOffset: number) => {
      const pts = spokeAngles.map((deg, i) => {
        const p = ptAt(deg, radius, i + seedOffset);
        return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      });
      return `M ${pts.join(' L ')} Z`;
    };

    const generatedRings = fullScreenShatter
      ? [makeWebRing(10, 2), makeWebRing(22, 4), makeWebRing(40, 7), makeWebRing(66, 11)]
      : [makeWebRing(14, 2), makeWebRing(34, 5)];

    const splinterCount = fullScreenShatter ? 36 : 10;
    const microSplinters = Array.from({ length: splinterCount }).map((_, idx) => {
      const angle = ((idx * (360 / splinterCount) + 12) * Math.PI) / 180;
      const dist = 24 + (idx % 4) * 16;
      return {
        id: `sp-${idx}`,
        x: Math.cos(angle) * dist * (fullScreenShatter ? 9.5 : 6.5),
        y: Math.sin(angle) * dist * (fullScreenShatter ? 9.5 : 6.5) + 95,
        rot: (idx % 2 === 0 ? 1 : -1) * (110 + idx * 18),
        size: 8 + (idx % 3) * 4,
      };
    });

    return {
      shards: list,
      cracks: generatedCracks,
      rings: generatedRings,
      splinters: microSplinters,
    };
  }, [impactX, impactY, fullScreenShatter]);

  if (reducedMotion) {
    return (
      <motion.div
        aria-hidden="true"
        initial={{ opacity: fullScreenShatter ? 0 : 1, x: fullScreenShatter ? 0 : '-100%' }}
        animate={{ opacity: fullScreenShatter ? 1 : 1, x: fullScreenShatter ? 0 : '100%' }}
        transition={{ duration: fullScreenShatter ? 0.55 : 0.24, ease: 'easeInOut' }}
        className={`pointer-events-none fixed inset-0 ${zIndexClass} ${
          fullScreenShatter ? 'bg-white' : 'border-x-2 border-amber-300 bg-slate-950/85'
        }`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 ${zIndexClass} overflow-hidden`}
    >
      {/* Solid Pure-White Light Burst on Final Break Full-Screen Shatter */}
      {fullScreenShatter && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.96, 1, 1] }}
          transition={{ duration: 1.35, times: [0, 0.14, 0.42, 1], ease: 'easeOut' }}
          className="absolute inset-0 bg-[#FFFFFF]"
        />
      )}

      {/* Impact Flash */}
      <motion.div
        initial={{ opacity: 0.98, scale: 0.15 }}
        animate={{ opacity: fullScreenShatter ? 0.85 : 0, scale: fullScreenShatter ? 7.5 : 2.8 }}
        transition={{ duration: fullScreenShatter ? 0.65 : 0.22, ease: 'easeOut' }}
        style={{ left: `${impactX}%`, top: `${impactY}%` }}
        className={`will-change-transform absolute h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full ${
          fullScreenShatter
            ? 'bg-[radial-gradient(circle,rgba(255,255,255,1)_0%,rgba(255,255,255,0.96)_48%,rgba(254,249,195,0.72)_78%,transparent_96%)]'
            : 'bg-[radial-gradient(circle,rgba(255,255,255,1)_0%,rgba(253,224,71,0.85)_30%,rgba(249,115,22,0.52)_62%,transparent_84%)]'
        }`}
      />

      {/* Spiderweb Fracture SVG */}
      <motion.svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        initial={{ opacity: 1 }}
        animate={{ opacity: fullScreenShatter ? 0.22 : 0 }}
        transition={{ duration: fullScreenShatter ? 1.1 : 0.34, delay: 0.14 }}
        className="absolute inset-0 h-full w-full"
      >
        {cracks.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke="rgba(255, 255, 255, 0.98)"
            strokeWidth={fullScreenShatter ? '0.62' : '0.34'}
          />
        ))}
        {rings.map((d, idx) => (
          <path
            key={`r-${idx}`}
            d={d}
            fill="none"
            stroke="rgba(254, 243, 199, 0.92)"
            strokeWidth={fullScreenShatter ? '0.44' : '0.24'}
          />
        ))}
        <circle
          cx={impactX}
          cy={impactY}
          r={fullScreenShatter ? '2.2' : '1.35'}
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeWidth="0.45"
        />
      </motion.svg>

      {/* GPU-Composited Flying Glass Shards */}
      {shards.map((shard) => (
        <motion.div
          key={shard.id}
          initial={{ opacity: 0.98, x: 0, y: 0, rotate: 0, scale: 1 }}
          animate={{
            opacity: 0,
            x: shard.dx,
            y: shard.dy,
            rotate: shard.rot,
            scale: 0.8,
          }}
          transition={{
            duration: fullScreenShatter ? 1.25 : 0.62,
            delay: 0.03 + shard.delay,
            ease: [0.16, 1, 0.3, 1],
          }}
          style={{
            clipPath: shard.clipPath,
            background: shard.bg,
            border: fullScreenShatter ? '2px solid rgba(255,255,255,0.92)' : '1px solid rgba(255,255,255,0.45)',
            transformOrigin: `${impactX}% ${impactY}%`,
          }}
          className="will-change-transform absolute inset-0"
        />
      ))}

      {/* Fast Glass Micro-Splinters */}
      {splinters.map((sp) => (
        <motion.div
          key={sp.id}
          style={{
            left: `${impactX}%`,
            top: `${impactY}%`,
            width: `${sp.size}px`,
            height: `${Math.max(4, sp.size * 0.6)}px`,
            clipPath: 'polygon(50% 0%, 100% 65%, 18% 100%)',
          }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
          animate={{
            x: sp.x,
            y: sp.y,
            opacity: 0,
            rotate: sp.rot,
            scale: 0.45,
          }}
          transition={{ duration: fullScreenShatter ? 1.05 : 0.48, delay: 0.03, ease: 'easeOut' }}
          className="will-change-transform absolute -translate-x-1/2 -translate-y-1/2 bg-white/95"
        />
      ))}
    </div>
  );
}
