"use client";
import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

/** Wer im Betriebssystem "Bewegung reduzieren" eingestellt hat, bekommt keine Animationen. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
