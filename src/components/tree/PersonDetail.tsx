"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Calendar } from "lucide-react";
import Image from "next/image";
import type { TreePerson } from "@/lib/tree-layout";
import { formatLifespan } from "@/lib/utils";

interface Props {
  person: TreePerson;
  onClose: () => void;
}

const genderColors = {
  MALE: { bg: "hsl(210, 55%, 92%)", ring: "hsl(210, 55%, 60%)", text: "hsl(210, 55%, 25%)" },
  FEMALE: { bg: "hsl(350, 55%, 92%)", ring: "hsl(350, 55%, 60%)", text: "hsl(350, 55%, 25%)" },
  OTHER: { bg: "hsl(38, 55%, 92%)", ring: "hsl(38, 55%, 60%)", text: "hsl(38, 55%, 25%)" },
  default: { bg: "hsl(40, 12%, 88%)", ring: "hsl(40, 12%, 60%)", text: "hsl(40, 12%, 30%)" },
};




const panelVariants = {
  hidden: { opacity: 0, x: 80, scale: 0.95 },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { type: "spring" as const, stiffness: 200, damping: 22 },
  },
  exit: {
    opacity: 0,
    x: 60,
    scale: 0.95,
    transition: { duration: 0.15, ease: "easeIn" as const },
  },
} as const;

const contentItemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.1 + i * 0.06, type: "spring" as const, stiffness: 120, damping: 16 },
  }),
};

export default function PersonDetail({ person, onClose }: Props) {
  const colors = genderColors[person.gender as keyof typeof genderColors] ?? genderColors.default;
  const initials = `${person.firstName[0]}${person.lastName[0]}`;
  const lifespan = formatLifespan(person.birthDate, person.deathDate);

  return (
    <AnimatePresence>
      <motion.div
        key={person.id}
        variants={panelVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="absolute top-4 right-4 w-72 rounded-2xl shadow-xl overflow-hidden z-50"
        style={{ background: "white", border: "1px solid hsl(40, 12%, 84%)" }}
      >
        {/* Header band */}
        <motion.div
          className="h-1.5"
          style={{ background: "hsl(350, 60%, 28%)" }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />

        <div className="p-5">
          <div className="flex items-start justify-between mb-4">
            <motion.div
              className="flex items-center gap-3"
              variants={contentItemVariants}
              custom={0}
              initial="hidden"
              animate="visible"
            >
              {person.photoUrl ? (
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  transition={{ type: "spring", stiffness: 300, damping: 12 }}
                >
                  <Image
                    src={person.photoUrl}
                    alt={person.firstName}
                    width={56}
                    height={56}
                    className="w-14 h-14 rounded-full object-cover"
                    style={{
                      border: `2.5px solid ${colors.ring}`,
                      filter: person.isLiving ? "none" : "grayscale(60%)",
                    }}
                  />
                </motion.div>
              ) : (
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center text-lg font-bold"
                  style={{ background: colors.bg, color: colors.text, border: `2.5px solid ${colors.ring}` }}
                >
                  {initials}
                </div>
              )}
              <div>
                <h2
                  className="text-base font-bold leading-tight"
                  style={{ fontFamily: "Georgia, serif", color: "hsl(20, 15%, 12%)" }}
                >
                  {person.firstName} {person.lastName}
                </h2>
                {person.maidenName && (
                  <p className="text-xs mt-0.5" style={{ color: "hsl(20, 10%, 50%)" }}>
                    née {person.maidenName}
                  </p>
                )}
                {!person.isLiving && (
                  <span
                    className="inline-block mt-1 text-xs px-1.5 py-0.5 rounded"
                    style={{ background: "hsl(40, 12%, 90%)", color: "hsl(20, 10%, 45%)" }}
                  >
                    Deceased
                  </span>
                )}
              </div>
            </motion.div>
            <motion.button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
              whileHover={{ scale: 1.15, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              transition={{ type: "spring", stiffness: 300, damping: 15 }}
              variants={contentItemVariants}
              custom={0}
              initial="hidden"
              animate="visible"
            >
              <X className="w-4 h-4" style={{ color: "hsl(20, 10%, 50%)" }} />
            </motion.button>
          </div>

          <motion.div
            className="space-y-2 text-sm"
            variants={contentItemVariants}
            custom={1}
            initial="hidden"
            animate="visible"
          >
            {lifespan && (
              <motion.div
                className="flex items-center gap-2"
                style={{ color: "hsl(20, 10%, 40%)" }}
                whileHover={{ x: 3 }}
                transition={{ type: "spring", stiffness: 200, damping: 12 }}
              >
                <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{lifespan}</span>
              </motion.div>
            )}
          </motion.div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
