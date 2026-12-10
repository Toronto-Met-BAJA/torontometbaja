"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { useBajaReducedMotion } from "@/components/motion/use-baja-reduced-motion";
import { title, subtitle } from "@/components/primitives";
import { subteams } from "@/config/data";
import { Button } from "@heroui/button";
import { Card, CardHeader, CardBody } from "@heroui/card";
import { Divider } from "@heroui/divider";
import { Link } from "@heroui/link";
import { DiscordIcon } from "@/components/icons";
import {
  SuspensionReveal,
  TerrainSweep,
} from "@/components/motion/baja-motion";
import teamPhotoImg from "../../resources/team_photo_winter_2026.jpeg";

export default function JoinPage() {
  const [selectedBay, setSelectedBay] = useState(0);
  const reduceMotion = useBajaReducedMotion();

  return (
    <div className="container mx-auto max-w-[80vw] flex flex-col gap-12 py-8 md:py-10">
      {/* Hero Section */}
      <SuspensionReveal className="text-center flex flex-col items-center gap-6">
        <h1 className={title({ size: "lg", class: "!text-5xl md:!text-7xl" })}>
          Join the Team
        </h1>
        <p className={subtitle({ class: "max-w-2xl" })}>
          No experience required — just passion. Whether you study engineering,
          business, or design, Toronto Met Baja Racing has a place for you to
          grow, build, and compete.
        </p>

        <div className="flex gap-4 items-center">
          <Button
            as={Link}
            color="primary"
            href="https://discord.com/invite/UVMvRb9VdV"
            variant="shadow"
            size="lg"
            isExternal
            startContent={<DiscordIcon size={24} />}
          >
            Join our Discord
          </Button>
        </div>
        <p className="text-default-500 text-small max-w-lg">
          Discord is your starting point. Join the server, introduce yourself,
          and attend a general meeting to get plugged in to real projects from
          day one.
        </p>
      </SuspensionReveal>

      {/* Subteams Grid */}
      <div className="flex flex-col gap-8">
        {/* Team Photo */}
        <SuspensionReveal
          direction="left"
          className="w-full overflow-hidden rounded-2xl shadow-lg"
        >
          <img
            src={teamPhotoImg.src}
            alt="TMU Baja Racing team photo — Winter 2026"
            className="w-full h-[300px] md:h-[400px] object-cover"
          />
        </SuspensionReveal>
        <div className="flex flex-col gap-3">
          <h2 className={title({ size: "sm" })}>Our Subteams</h2>
          <p className="text-default-600">
            Choose a crew bay to highlight the work you could take on.
          </p>
          <TerrainSweep />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subteams.map((team, index) => (
            <SuspensionReveal
              key={team.name}
              delay={(index % 3) * 0.06}
              hover
              className="h-full"
            >
              <Card
                className={`relative h-full py-0 overflow-hidden border-2 ${selectedBay === index ? "border-[#EE3124]" : "border-transparent"}`}
              >
                <motion.div
                  aria-hidden="true"
                  data-baja-motion
                  className={`absolute top-0 left-0 right-0 h-1 bg-[#EE3124] z-10 origin-left ${selectedBay !== index ? "invisible" : ""}`}
                  initial={false}
                  animate={{ scaleX: selectedBay === index ? 1 : 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.25 }}
                />
                {team.image && (
                  <div className="w-full h-[180px] overflow-hidden">
                    <img
                      src={team.image}
                      alt={team.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <CardHeader className="pb-0 pt-4 px-4 flex-col items-start">
                  <button
                    type="button"
                    aria-pressed={selectedBay === index}
                    aria-label={`Highlight ${team.name} crew bay`}
                    onClick={() => setSelectedBay(index)}
                    className={`mb-3 inline-flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wider focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EE3124] ${selectedBay === index ? "bg-[#C9251B] text-white" : "bg-default-100 text-default-700 hover:bg-default-200"}`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rotate-45 bg-current"
                    />
                    Bay {String(index + 1).padStart(2, "0")} ·{" "}
                    {selectedBay === index ? "Selected" : "Explore"}
                  </button>
                  <h4 className="font-bold text-2xl text-primary">
                    {team.name}
                  </h4>
                  <small className="text-default-600 mt-2 text-left">
                    {team.description}
                  </small>
                </CardHeader>
                <CardBody className="overflow-visible py-2">
                  {team.responsibilities && (
                    <div className="mt-4">
                      <p className="text-sm font-semibold mb-2">
                        Responsibilities:
                      </p>
                      <ul className="list-disc pl-5 text-sm text-default-600 space-y-1">
                        {team.responsibilities.map((item, i) => (
                          <motion.li
                            key={item}
                            data-baja-motion
                            initial={false}
                            animate={{
                              x: selectedBay === index && !reduceMotion ? 3 : 0,
                            }}
                            transition={{
                              duration: reduceMotion ? 0 : 0.2,
                              delay: reduceMotion ? 0 : i * 0.025,
                            }}
                            className={
                              selectedBay === index ? "text-default-900" : ""
                            }
                          >
                            {item}
                          </motion.li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <Divider className="my-3 opacity-40" />
                  <div>
                    <p className="text-sm font-semibold mb-2">
                      What you will learn:
                    </p>
                    <ul className="list-disc pl-5 text-sm text-default-600 space-y-1">
                      {team.learn.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </CardBody>
              </Card>
            </SuspensionReveal>
          ))}
        </div>
      </div>
    </div>
  );
}
