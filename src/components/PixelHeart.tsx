import { motion } from 'motion/react';

const LEFT_HALF_PATH =
  'M2 0h4v1H2z M1 1h6v1H1z M0 2h8v1H0z M0 3h9v1H0z M0 4h8v1H0z M0 5h7v1H0z M1 6h7v1H1z M1 7h8v1H1z M2 8h6v1H2z M3 9h4v1H3z M4 10h4v1H4z M5 11h4v1H5z M6 12h2v1H6z M7 13h1v1H7z';

const RIGHT_HALF_PATH =
  'M10 0h4v1h-4z M9 1h6v1H9z M8 2h8v1H8z M9 3h7v1H9z M8 4h8v1H8z M7 5h9v1H7z M8 6h7v1H8z M9 7h6v1H9z M8 8h6v1H8z M7 9h6v1H7z M8 10h4v1H8z M9 11h2v1H9z M8 12h2v1H8z M8 13h1v1H8z';

interface PixelHeartProps {
  broken?: boolean;
  empty?: boolean;
  className?: string;
}

export function PixelHeart({
  broken = false,
  empty = false,
  className = 'h-7 w-8',
}: PixelHeartProps) {
  const fill = empty ? '#475569' : '#EF1A1A';

  return (
    <svg
      viewBox="-4 -2 24 18"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={className}
    >
      <motion.g
        initial={false}
        animate={
          broken
            ? { x: -2.1, y: 0.3, rotate: -6 }
            : { x: 0, y: 0, rotate: 0 }
        }
        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        style={{ transformOrigin: '6px 7px' }}
      >
        <path d={LEFT_HALF_PATH} fill={fill} />
      </motion.g>
      <motion.g
        initial={false}
        animate={
          broken
            ? { x: 2.1, y: 0.3, rotate: 6 }
            : { x: 0, y: 0, rotate: 0 }
        }
        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        style={{ transformOrigin: '10px 7px' }}
      >
        <path d={RIGHT_HALF_PATH} fill={fill} />
      </motion.g>
    </svg>
  );
}
