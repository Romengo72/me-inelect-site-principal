// src/components/SpinningLogo.tsx
import { motion } from 'framer-motion';

interface SpinningLogoProps {
  size?: number;
  duration?: number;
  className?: string;
}

export default function SpinningLogo({
  size = 40,
  duration = 10,
  className = '',
}: SpinningLogoProps) {
  return (
    <div
      className={className}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        perspective: '1000px',
      }}
    >
      <motion.div
        animate={{ rotateY: 360 }}
        transition={{ repeat: Infinity, duration, ease: 'linear' }}
        style={{
          transformStyle: 'preserve-3d',
          width: '100%',
          height: '100%',
          position: 'relative',
        }}
      >
        {/* Face avant */}
        <div
          className="absolute inset-0 rounded-full bg-brand-dark border-2 border-brand-red overflow-hidden"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <img
            src="/logo.png"
            alt="ME INELECT"
            className="w-full h-full object-cover"
          />
        </div>
        {/* Face arrière */}
        <div
          className="absolute inset-0 rounded-full bg-brand-dark border-2 border-brand-red overflow-hidden"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <img
            src="/logo.png"
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover"
          />
        </div>
      </motion.div>
    </div>
  );
}