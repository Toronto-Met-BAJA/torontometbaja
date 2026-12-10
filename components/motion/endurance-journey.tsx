"use client";

import { useRef } from "react";
import { motion, useScroll, useSpring } from "motion/react";

import { SuspensionReveal } from "@/components/motion/baja-motion";
import { useBajaReducedMotion } from "@/components/motion/use-baja-reduced-motion";

const checkpoints = [
  {
    stage: "1983 / THE STARTING LINE",
    name: "A legacy takes shape",
    description:
      "Founded in 1983, the team began a tradition of student-built off-road engineering that continues today.",
    elevation: "md:translate-y-6",
  },
  {
    stage: "01 / ENGINEER",
    name: "Prove the design",
    description:
      "Turn classroom knowledge into a vehicle, then defend the engineering through cost evaluation, design judging, and sales presentation.",
    elevation: "md:-translate-y-2",
  },
  {
    stage: "02 / BUILD & TEST",
    name: "Find the grip",
    description:
      "Fabricate, tune, and test the car for acceleration, tight maneuvers, and the demands of suspension and traction courses.",
    elevation: "md:-translate-y-6",
  },
  {
    stage: "03 / ENDURE",
    name: "Go the distance",
    description:
      "Bring the whole team together for a four-hour endurance race, where rugged terrain puts every engineering decision to the test.",
    elevation: "md:translate-y-2",
  },
];

/** A scroll-driven checkpoint rail; the terrain and content keep fixed geometry. */
export function EnduranceJourney() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useBajaReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 80%", "end 45%"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <section
      ref={sectionRef}
      aria-labelledby="journey-heading"
      className="relative isolate flex flex-col gap-8"
    >
      <SuspensionReveal className="flex flex-col gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#C9251B] dark:text-[#EE3124]">
          From the starting line to the finish
        </p>
        <h2 className="text-3xl font-black italic" id="journey-heading">
          BUILT FOR THE <span className="text-[#EE3124]">LONG RUN</span>
        </h2>
      </SuspensionReveal>

      <div className="relative py-4 md:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-[11px] top-4 w-px overflow-hidden bg-default-200 md:bottom-auto md:left-0 md:top-[58px] md:h-px md:w-full"
        >
          <motion.div
            className="hidden h-full w-full origin-left bg-[#EE3124] md:block"
            data-baja-motion="progress"
            style={{ scaleX: reducedMotion ? 1 : progress }}
          />
          <motion.div
            className="h-full w-full origin-top bg-[#EE3124] md:hidden"
            data-baja-motion="progress"
            style={{ scaleY: reducedMotion ? 1 : progress }}
          />
        </div>

        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 hidden h-28 w-full text-[#EE3124]/10 md:block"
          preserveAspectRatio="none"
          viewBox="0 0 1000 120"
        >
          <path
            d="M0 100 125 82 250 98 375 45 500 66 625 18 750 54 875 40 1000 78"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>

        <ol className="relative grid gap-6 md:grid-cols-4 md:gap-5">
          {checkpoints.map((checkpoint, index) => (
            <li key={checkpoint.stage} className={checkpoint.elevation}>
              <SuspensionReveal
                className="relative flex h-full flex-col pl-9 md:pl-0"
                delay={index * 0.06}
                distance={18}
              >
                <span
                  aria-hidden="true"
                  className="absolute left-1 top-2 h-4 w-4 shrink-0 rotate-45 border-2 border-[#EE3124] bg-background md:relative md:left-auto md:top-auto md:mb-5 md:block"
                />
                <div className="flex-1 rounded-2xl border border-default-200 bg-background p-5">
                  <p className="mb-3 font-mono text-[10px] font-bold tracking-wider text-[#C9251B] dark:text-[#EE3124]">
                    {checkpoint.stage}
                  </p>
                  <h3 className="mb-2 text-lg font-bold text-default-800">
                    {checkpoint.name}
                  </h3>
                  <p className="text-sm leading-relaxed text-default-600">
                    {checkpoint.description}
                  </p>
                </div>
              </SuspensionReveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
