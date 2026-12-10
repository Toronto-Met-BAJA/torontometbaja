import { title } from "@/components/primitives";
import { teamMembers } from "@/config/data";
import { Card, CardHeader, CardBody } from "@heroui/card";
import { Avatar } from "@heroui/avatar";
import {
  SuspensionReveal,
  TerrainSweep,
} from "@/components/motion/baja-motion";

export default function TeamPage() {
  return (
    <div className="container mx-auto max-w-[80vw] flex flex-col gap-8 py-8 md:py-10">
      <SuspensionReveal className="text-center">
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.24em] text-[#C9251B] dark:text-[#EE3124]">
          The race crew
        </p>
        <h1 className={title()}>Meet the Team</h1>
        <p className="mt-4 text-lg text-default-500">
          The minds behind the machine.
        </p>
        <TerrainSweep className="mx-auto mt-6 max-w-md" />
      </SuspensionReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {teamMembers.map((member, index) => (
          <SuspensionReveal
            key={member.name}
            delay={(index % 3) * 0.07}
            hover
            className="group h-full"
          >
            <Card className="relative h-full py-6 border border-transparent group-hover:border-[#EE3124]/40 focus-within:border-[#EE3124]/60">
              <div
                aria-hidden="true"
                className="absolute left-4 top-3 flex items-center gap-2 text-xs font-mono text-default-500"
              >
                <span className="h-1.5 w-1.5 bg-[#EE3124] rotate-45" />
                {String(index + 1).padStart(2, "0")}
              </div>
              <CardHeader className="pb-0 pt-2 px-4 flex-col items-center">
                {member.linkedin ? (
                  <a
                    href={member.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${member.name} on LinkedIn`}
                    className="rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EE3124]"
                  >
                    <Avatar
                      isBordered
                      color="primary"
                      src={member.imageUrl}
                      className="w-44 h-44 text-large mb-4 shadow-lg ring-offset-2 ring-offset-background"
                    />
                  </a>
                ) : (
                  <Avatar
                    isBordered
                    color="primary"
                    src={member.imageUrl}
                    className="w-44 h-44 text-large mb-4 shadow-sm"
                  />
                )}
                <p className="text-small uppercase font-bold text-default-600 mt-2">
                  {member.role}
                </p>
                <h4 className="font-bold text-2xl">{member.name}</h4>
              </CardHeader>
              <CardBody className="overflow-visible py-2 text-center">
                <p className="text-default-500 px-6 text-lg">{member.bio}</p>
              </CardBody>
            </Card>
          </SuspensionReveal>
        ))}
      </div>
    </div>
  );
}
