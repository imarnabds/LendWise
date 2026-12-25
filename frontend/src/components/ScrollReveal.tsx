import React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';

export type RevealDirection = 'up' | 'down' | 'left' | 'right' | 'none';

const REVEAL_EASE = [0.22, 1, 0.36, 1] as const;

function getOffset(direction: RevealDirection, distance: number): { x: number; y: number } {
  switch (direction) {
    case 'up':
      return { x: 0, y: distance };
    case 'down':
      return { x: 0, y: -distance };
    case 'left':
      return { x: -distance, y: 0 };
    case 'right':
      return { x: distance, y: 0 };
    case 'none':
    default:
      return { x: 0, y: 0 };
  }
}

export interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  direction?: RevealDirection;
  distance?: number;
  delay?: number;
  duration?: number;
  scale?: number;
  /** Animate immediately on mount (use for above-the-fold hero content). */
  immediate?: boolean;
  /** Reveal only the first time the element enters the viewport. */
  once?: boolean;
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className,
  style,
  direction = 'up',
  distance = 28,
  delay = 0,
  duration = 0.58,
  scale,
  immediate = false,
  once = true
}) => {
  const prefersReducedMotion = useReducedMotion();
  if (prefersReducedMotion) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }

  const { x, y } = getOffset(direction, distance);
  const initialState = {
    opacity: 0,
    x,
    y,
    ...(scale !== undefined ? { scale } : {})
  };
  const visibleState = {
    opacity: 1,
    x: 0,
    y: 0,
    ...(scale !== undefined ? { scale: 1 } : {})
  };

  if (immediate) {
    return (
      <motion.div
        className={className}
        style={style}
        initial={initialState}
        animate={visibleState}
        transition={{ duration, delay, ease: REVEAL_EASE }}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      className={className}
      style={style}
      initial={initialState}
      whileInView={visibleState}
      viewport={{ once, amount: 'some' }}
      transition={{ duration, delay, ease: REVEAL_EASE }}
    >
      {children}
    </motion.div>
  );
};

export interface ScrollStaggerProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  staggerDelay?: number;
  delayChildren?: number;
  immediate?: boolean;
  once?: boolean;
}

export const ScrollStagger: React.FC<ScrollStaggerProps> = ({
  children,
  className,
  style,
  staggerDelay = 0.08,
  delayChildren = 0,
  immediate = false,
  once = true
}) => {
  const prefersReducedMotion = useReducedMotion();
  if (prefersReducedMotion) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: staggerDelay,
        delayChildren
      }
    }
  };

  if (immediate) {
    return (
      <motion.div
        className={className}
        style={style}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      className={className}
      style={style}
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once, amount: 'some' }}
    >
      {children}
    </motion.div>
  );
};

export interface ScrollStaggerItemProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  direction?: RevealDirection;
  distance?: number;
  duration?: number;
  scale?: number;
}

export const ScrollStaggerItem: React.FC<ScrollStaggerItemProps> = ({
  children,
  className,
  style,
  direction = 'up',
  distance = 24,
  duration = 0.52,
  scale
}) => {
  const prefersReducedMotion = useReducedMotion();
  if (prefersReducedMotion) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }

  const { x, y } = getOffset(direction, distance);
  const itemVariants: Variants = {
    hidden: {
      opacity: 0,
      x,
      y,
      ...(scale !== undefined ? { scale } : {})
    },
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      ...(scale !== undefined ? { scale: 1 } : {}),
      transition: { duration, ease: REVEAL_EASE }
    }
  };

  return (
    <motion.div className={className} style={style} variants={itemVariants}>
      {children}
    </motion.div>
  );
};
