"use client";

import { forwardRef, useState } from "react";
import Image from "next/image";
import { ChevronDown, Users } from "lucide-react";
import { motion } from "framer-motion";
import type { TreePerson } from "@/lib/tree-layout";
import { formatLifespan } from "@/lib/utils";

const genderStyles = {
  MALE: {
    ring: "hsl(210, 55%, 62%)",
    avatar: "hsl(210, 55%, 86%)",
    avatarText: "hsl(210, 55%, 28%)",
    badge: "hsl(210, 55%, 58%)",
    glow: "210 55% 62%",
  },
  FEMALE: {
    ring: "hsl(350, 55%, 65%)",
    avatar: "hsl(350, 55%, 88%)",
    avatarText: "hsl(350, 55%, 30%)",
    badge: "hsl(350, 55%, 60%)",
    glow: "350 55% 65%",
  },
  OTHER: {
    ring: "hsl(38, 55%, 58%)",
    avatar: "hsl(38, 55%, 87%)",
    avatarText: "hsl(38, 55%, 30%)",
    badge: "hsl(38, 55%, 52%)",
    glow: "38 55% 58%",
  },
};
const defaultStyle = {
  ring: "hsl(40, 12%, 65%)",
  avatar: "hsl(40, 12%, 85%)",
  avatarText: "hsl(20, 15%, 35%)",
  badge: "hsl(38, 45%, 50%)",
  glow: "40 12% 65%",
};

interface Props {
  person: TreePerson;
  isExpanded: boolean;
  childCount: number;
  onClick: () => void;
}

const PersonNodeCard = forwardRef<HTMLDivElement, Props>(
  ({ person, isExpanded, childCount, onClick }, ref) => {
    const style = genderStyles[person.gender as keyof typeof genderStyles] ?? defaultStyle;
    const initials = `${person.firstName?.[0] ?? "?"}${person.lastName?.[0] ?? "?"}`.toUpperCase();
    const lifespan = formatLifespan(person.birthDate, person.deathDate);
    const hasChildren = childCount > 0;
    const [isHovered, setIsHovered] = useState(false);

    return (
      <motion.div
        ref={ref}
        onClick={onClick}
        role="button"
        tabIndex={0}
        aria-expanded={hasChildren ? isExpanded : undefined}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onClick()}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        whileHover={{
          y: -6,
          boxShadow: `0 16px 40px hsl(20 15% 12% / 0.18), 0 0 0 1px hsl(${style.glow} / 0.3)`,
          transition: { type: "spring", stiffness: 250, damping: 18 },
        }}
        whileTap={{
          scale: 0.97,
          boxShadow: "0 4px 12px hsl(20 15% 12% / 0.12)",
          transition: { duration: 0.08 },
        }}
        className="relative flex flex-col items-center cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        style={{
          width: 180,
          minHeight: 158,
          padding: "20px 16px 14px",
          borderRadius: 16,
          background: isExpanded
            ? "hsl(0, 0%, 100%)"
            : `linear-gradient(145deg, hsl(40 20% 99% / 0.95) 0%, hsl(40 12% 94% / 0.98) 100%)`,
          backdropFilter: "blur(4px)",
          border: isExpanded
            ? "2px solid hsl(38, 65%, 52%)"
            : `1.5px solid ${style.ring}`,
          boxShadow: isExpanded
            ? `0 8px 28px hsl(38 65% 45% / 0.22), inset 0 1px 0 hsl(0 0% 100% / 0.6)`
            : `0 2px 12px hsl(20 15% 12% / 0.08), inset 0 1px 0 hsl(0 0% 100% / 0.5)`,
        }}
      >
        {/* Top accent line */}
        <motion.div
          className="absolute top-0 rounded-b-full"
          style={{
            height: 3,
            background: isExpanded ? "hsl(38, 65%, 52%)" : style.ring,
            opacity: 0.75,
          }}
          animate={{
            left: isHovered || isExpanded ? "12px" : "20px",
            right: isHovered || isExpanded ? "12px" : "20px",
          }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        />

        {/* Accent shine dot */}
        {isExpanded && (
          <motion.div
            className="absolute -top-1 -right-1 w-3 h-3 rounded-full"
            style={{ background: "hsl(38, 65%, 52%)" }}
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.3, 1] }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />
        )}

        {/* Avatar — fixed 48px */}
        <div className="flex-shrink-0 w-12 h-12 mb-2.5">
          {person.photoUrl ? (
            <motion.div
              whileHover={{ scale: 1.08 }}
              transition={{ type: "spring", stiffness: 300, damping: 12 }}
              className="w-full h-full"
            >
              <Image
                src={person.photoUrl}
                alt={`${person.firstName} ${person.lastName}`}
                width={48}
                height={48}
                className="w-full h-full rounded-full object-cover"
                style={{
                  border: `2.5px solid ${style.ring}`,
                  filter: person.isLiving ? "none" : "grayscale(65%)",
                }}
              />
            </motion.div>
          ) : (
            <motion.div
              whileHover={{ scale: 1.08 }}
              transition={{ type: "spring", stiffness: 300, damping: 12 }}
              className="w-full h-full"
            >
              <div
                className="w-full h-full rounded-full flex items-center justify-center text-sm font-bold"
                style={{
                  background: `linear-gradient(135deg, ${style.avatar}, ${style.avatar}dd)`,
                  color: style.avatarText,
                  border: `2.5px solid ${style.ring}`,
                  filter: person.isLiving ? "none" : "grayscale(55%)",
                  fontFamily: "Georgia, serif",
                }}
              >
                {initials}
              </div>
            </motion.div>
          )}
        </div>

        {/* Name block — fixed height area */}
        <div className="w-full text-center overflow-hidden" style={{ minHeight: 42 }}>
          <div
            className="text-xs font-semibold leading-snug truncate max-w-full"
            style={{ color: "hsl(20, 15%, 12%)", fontFamily: "Georgia, serif" }}
            title={`${person.firstName} ${person.lastName}`}
          >
            {person.firstName}
            {!person.isLiving && (
              <span className="ml-1 opacity-40 font-normal">†</span>
            )}
          </div>
          <div
            className="text-[11px] leading-snug truncate max-w-full"
            style={{ color: "hsl(20, 10%, 42%)" }}
            title={person.lastName + (person.maidenName ? ` née ${person.maidenName}` : "")}
          >
            {person.lastName}
            {person.maidenName && (
              <span style={{ color: "hsl(20, 10%, 60%)", fontSize: 9 }}>
                {" "}née {person.maidenName}
              </span>
            )}
          </div>
          {lifespan && (
            <div
              className="truncate max-w-full"
              style={{ color: "hsl(20, 10%, 58%)", fontSize: 9, lineHeight: 1.3, marginTop: 1 }}
            >
              {lifespan}
            </div>
          )}
        </div>

        {/* Spacer to push badge to bottom */}
        <div className="flex-1 min-h-[4px]" />

        {/* Child count badge */}
        {hasChildren && (
          <motion.div
            className="flex items-center gap-1 rounded-full px-2 py-0.5"
            style={{
              background: isExpanded ? "hsl(38, 65%, 52%)" : "hsl(40, 12%, 88%)",
              color: isExpanded ? "hsl(0, 0%, 100%)" : "hsl(20, 10%, 48%)",
            }}
            layout
            transition={{ type: "spring", stiffness: 200, damping: 18 }}
          >
            <motion.div
              animate={{ rotate: isExpanded ? 180 : 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 14 }}
            >
              <ChevronDown className="w-2.5 h-2.5" />
            </motion.div>
            <Users className="w-2.5 h-2.5 flex-shrink-0" />
            <span style={{ fontSize: 9, fontWeight: 700 }}>{childCount}</span>
          </motion.div>
        )}
      </motion.div>
    );
  }
);

PersonNodeCard.displayName = "PersonNodeCard";
export default PersonNodeCard;
