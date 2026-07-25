import { motion } from 'framer-motion';

/**
 * Camera-shutter page-entry effect: a white overlay at 8% opacity
 * flashes once for 120ms on mount — the signature profile transition.
 */
export default function ShutterFlash() {
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[70] bg-white"
      initial={{ opacity: 0.08 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 0.12, ease: 'easeOut' }}
    />
  );
}
