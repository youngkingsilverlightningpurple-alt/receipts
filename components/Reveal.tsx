"use client";

import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";
import { EASE, container, rise, fade, scaleIn } from "@/lib/motion";

/* Sequential, soft page-entrance primitives.
   Usage: <Reveal> wraps children in staggered rise-in. */

export function Reveal({
  children,
  className,
  delay = 0,
  variant = "rise",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  variant?: "rise" | "fade" | "scale";
}) {
  const v: Variants = variant === "fade" ? fade : variant === "scale" ? scaleIn : rise;
  return (
    <motion.div
      className={className}
      variants={v}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-40px" }}
      transition={{ delay }}
    >
      {children}
    </motion.div>
  );
}

export function Stagger({
  children,
  className,
  gap = 0.09,
}: {
  children: ReactNode;
  className?: string;
  gap?: number;
}) {
  return (
    <motion.div
      className={className}
      variants={{ ...container, show: { transition: { staggerChildren: gap, delayChildren: 0.1 } } }}
      initial="hidden"
      animate="show"
    >
      {children}
    </motion.div>
  );
}

export function Item({
  children,
  className,
  variant = "rise",
}: {
  children: ReactNode;
  className?: string;
  variant?: "rise" | "fade" | "scale";
}) {
  const v: Variants = variant === "fade" ? fade : variant === "scale" ? scaleIn : rise;
  return (
    <motion.div className={className} variants={v}>
      {children}
    </motion.div>
  );
}

export { EASE };
