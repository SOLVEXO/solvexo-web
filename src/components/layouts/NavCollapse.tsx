import type { ReactNode } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';

/** The items of a sidebar group: they slide open and shut instead of popping. */
export function NavCollapse({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="items"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
