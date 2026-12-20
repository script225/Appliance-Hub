"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  AnimatePresence,
} from "framer-motion";

export interface FloatCursorImage {
  src: string;
  alt?: string;
  /** optional tilt in degrees */
  rotate?: number;
}

interface FloatCursorProps {
  images: FloatCursorImage[];
  children: React.ReactNode;
  /** Width of floating card (px). Default 280 */
  imageWidth?: number;
  /** Height of floating card (px). Default 190 */
  imageHeight?: number;
  /** Spring stiffness — higher = snappier. Default 130 */
  stiffness?: number;
  /** Spring damping. Default 18 */
  damping?: number;
  /** Time in ms before cycling to next image. Default 1800 */
  cycleDuration?: number;
  /** Pixel offset so the card doesn't sit directly under the pointer */
  offsetX?: number;
  offsetY?: number;
}

/**
 * FloatCursor
 * Wraps any content. On hover, a floating image card appears and smoothly
 * tracks the cursor using Framer Motion springs. Images cycle automatically.
 * Styled to ORYZO palette (dark border, borderRadius 12).
 */
export function FloatCursor({
  images,
  children,
  imageWidth    = 280,
  imageHeight   = 190,
  stiffness     = 130,
  damping       = 18,
  cycleDuration = 1800,
  offsetX       = 24,
  offsetY       = -40,
}: FloatCursorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cycleRef     = useRef<ReturnType<typeof setInterval> | null>(null);

  const [hovering, setHovering] = useState(false);
  const [imgIdx,   setImgIdx]   = useState(0);

  /* Raw mouse position relative to container */
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  /* Spring-smoothed card position */
  const cardX = useSpring(rawX, { stiffness, damping, mass: 0.5 });
  const cardY = useSpring(rawY, { stiffness, damping, mass: 0.5 });

  /* Cursor dot (snaps to raw, no spring — feels better for a dot) */
  const dotX = useTransform(rawX, v => v - 6);
  const dotY = useTransform(rawY, v => v - 6);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      rawX.set(e.clientX - rect.left + offsetX);
      rawY.set(e.clientY - rect.top  + offsetY);
    },
    [rawX, rawY, offsetX, offsetY]
  );

  const handleMouseEnter = useCallback(() => {
    setHovering(true);
    if (images.length > 1) {
      cycleRef.current = setInterval(
        () => setImgIdx(i => (i + 1) % images.length),
        cycleDuration
      );
    }
  }, [images.length, cycleDuration]);

  const handleMouseLeave = useCallback(() => {
    setHovering(false);
    if (cycleRef.current) {
      clearInterval(cycleRef.current);
      cycleRef.current = null;
    }
  }, []);

  useEffect(() => () => {
    if (cycleRef.current) clearInterval(cycleRef.current);
  }, []);

  const current = images[imgIdx % images.length];

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ position: "relative", cursor: "none" }}
    >
      {children}

      {/* Floating image card */}
      <AnimatePresence mode="wait">
        {hovering && (
          <motion.div
            key={imgIdx}
            style={{
              position:     "absolute",
              top:          0,
              left:         0,
              x:            cardX,
              y:            cardY,
              width:        imageWidth,
              height:       imageHeight,
              pointerEvents: "none",
              zIndex:       50,
              rotate:       current.rotate ?? 0,
            }}
            initial={{ opacity: 0, scale: 0.82 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{    opacity: 0, scale: 0.88 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.src}
              alt={current.alt ?? ""}
              draggable={false}
              style={{
                width:     "100%",
                height:    "100%",
                objectFit: "cover",
                borderRadius: "12px",
                border:    "1px solid #DDD6FE",
                display:   "block",
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom burnt-sienna cursor dot */}
      <AnimatePresence>
        {hovering && (
          <motion.div
            key="cursor-dot"
            style={{
              position:     "absolute",
              top:          0,
              left:         0,
              x:            dotX,
              y:            dotY,
              width:        12,
              height:       12,
              borderRadius: "50%",
              background:   "#DB2777",
              pointerEvents: "none",
              zIndex:       51,
            }}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{    opacity: 0, scale: 0 }}
            transition={{ duration: 0.15 }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
