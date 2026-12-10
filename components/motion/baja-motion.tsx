"use client";

import type { HTMLMotionProps } from "motion/react";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useTransform,
} from "motion/react";

import { useBajaReducedMotion } from "./use-baja-reduced-motion";

/** A short compression/rebound shared by the vehicle, crew, and partner pages. */
export const suspensionSpring = {
  type: "spring" as const,
  stiffness: 210,
  damping: 26,
  mass: 0.8,
};

// Three complete tread periods along the gradient's horizontal projection.
const trackTravel = 96 / Math.sin((115 * Math.PI) / 180);

type SuspensionRevealProps = HTMLMotionProps<"div"> & {
  delay?: number;
  direction?: "up" | "left" | "right";
  distance?: number;
  hover?: boolean;
};

export function SuspensionReveal({
  children,
  className,
  delay = 0,
  direction = "up",
  distance = 24,
  hover = false,
  ...props
}: SuspensionRevealProps) {
  const reducedMotion = useBajaReducedMotion();
  const offset = {
    x: direction === "left" ? -distance : direction === "right" ? distance : 0,
    y: direction === "up" ? distance : 0,
  };

  return (
    <motion.div
      {...props}
      className={className}
      data-baja-motion="reveal"
      // Keep exported HTML readable before hydration and if JavaScript is unavailable.
      initial={reducedMotion ? false : { ...offset, opacity: 0.75 }}
      transition={
        reducedMotion ? { duration: 0 } : { ...suspensionSpring, delay }
      }
      viewport={{ once: true, amount: "some", margin: "0px 0px -24px 0px" }}
      whileHover={hover && !reducedMotion ? { y: -4 } : undefined}
      whileInView={{ x: 0, y: 0, opacity: 1 }}
    >
      {children}
    </motion.div>
  );
}

type TerrainSweepProps = {
  className?: string;
  continuous?: boolean;
};

/** Decorative tire tracks: translation only, clipped and never above page controls. */
export function TerrainSweep({
  className = "",
  continuous = false,
}: TerrainSweepProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "40px" });
  const reducedMotion = useBajaReducedMotion();
  const trackX = useMotionValue(0);
  const [paused, setPaused] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const update = () => setPageVisible(document.visibilityState === "visible");

    update();
    document.addEventListener("visibilitychange", update);

    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const moving =
    continuous && inView && pageVisible && !reducedMotion && !paused;

  useEffect(() => {
    if (reducedMotion) {
      trackX.set(0);

      return;
    }
    if (!moving) return;

    // Equivalent tread phases allow a seamless restart without a visible jump.
    const phase = ((trackX.get() % trackTravel) + trackTravel) % trackTravel;

    trackX.set(phase);
    const controls = animate(trackX, [phase, phase - trackTravel], {
      duration: 4.8,
      repeat: Infinity,
      ease: "linear",
    });

    return () => controls.stop();
  }, [moving, reducedMotion, trackX]);

  return (
    <div
      ref={ref}
      className={`baja-track relative isolate overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <motion.div
          className="baja-track-treads absolute -inset-x-32 inset-y-0"
          data-baja-motion="track"
          initial={false}
          style={{ x: trackX }}
        />
        <motion.div
          className="absolute bottom-1/2 left-0 h-px w-full origin-left bg-[#EE3124]/40"
          data-baja-motion="sweep"
          initial={reducedMotion ? false : { scaleX: 0 }}
          transition={{
            duration: reducedMotion ? 0 : 0.9,
            ease: [0.22, 1, 0.36, 1],
          }}
          viewport={{ once: true }}
          whileInView={{ scaleX: 1 }}
        />
      </div>
      {continuous && (
        <button
          aria-label={paused ? "Play track animation" : "Pause track animation"}
          aria-pressed={paused}
          className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-background px-3 py-1 text-xs font-medium text-foreground ring-1 ring-default-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EE3124] motion-reduce:hidden"
          type="button"
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? "Play motion" : "Pause motion"}
        </button>
      )}
    </div>
  );
}

type TelemetryCounterProps = {
  value: number;
  suffix?: string;
  label?: string;
  className?: string;
};

/** Reserve final numeral width and expose only the final reading to assistive tech. */
export function TelemetryCounter({
  value,
  suffix = "",
  label,
  className,
}: TelemetryCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reducedMotion = useBajaReducedMotion();
  const reading = useMotionValue(value);
  const rounded = useTransform(
    reading,
    (latest) => `${Math.round(latest)}${suffix}`,
  );

  useEffect(() => {
    if (!inView || reducedMotion) {
      reading.set(value);

      return;
    }

    reading.set(0);
    const controls = animate(reading, value, {
      duration: 1.1,
      ease: [0.16, 1, 0.3, 1],
    });

    return () => controls.stop();
  }, [inView, reading, reducedMotion, value]);

  return (
    <span
      ref={ref}
      className={`relative inline-grid tabular-nums ${className || ""}`}
    >
      <span className="sr-only">
        {value}
        {suffix}
        {label ? ` ${label}` : ""}
      </span>
      <span aria-hidden="true" className="invisible">
        {value}
        {suffix}
      </span>
      <motion.span
        data-baja-counter
        aria-hidden="true"
        className="absolute inset-0"
      >
        {rounded}
      </motion.span>
    </span>
  );
}
