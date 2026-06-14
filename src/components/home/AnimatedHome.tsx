"use client";

import { useEffect, useState, useRef } from "react";
import { motion, useInView } from "framer-motion";
import Link from "next/link";
import { TreeDeciduous, Users, ChevronDown, Sparkles } from "lucide-react";

/* ── Seeded PRNG (deterministic, pure) ── */
function mulberry32(a: number) {
  return function() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ── Star particle data (module-level to avoid hydration mismatch) ── */
const _starRng = mulberry32(42);
const STAR_DATA: { x: number; y: number; size: number; d: number; o: number; hue: string }[] = [];
for (let i = 0; i < 60; i++) {
  STAR_DATA.push({
    x: _starRng() * 100,
    y: _starRng() * 100,
    size: _starRng() * 2 + 0.5,
    d: _starRng() * 50 + 15,
    o: _starRng() * 0.4 + 0.05,
    hue: `hsl(${38 + Math.floor(_starRng() * 20)}, ${30 + Math.floor(_starRng() * 20)}%, ${60 + Math.floor(_starRng() * 30)}%)`,
  });
}

/* ── Star particle background ── */
function Stars() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {STAR_DATA.map((s, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${s.x}%`, top: `${s.y}%`,
            width: s.size, height: s.size,
            background: s.hue,
            opacity: s.o,
          }}
          animate={{ opacity: [s.o, s.o * 0.3, s.o] }}
          transition={{ duration: s.d * 0.06, repeat: Infinity, ease: "easeInOut", delay: i * 0.2 }}
        />
      ))}
    </div>
  );
}

/* ── 3D rotating ring ── */
function RotatingRing({ size, color, delay, top, left, duration }: {
  size: number; color: string; delay: number; top: string; left: string; duration: number;
}) {
  return (
    <motion.div
      className="absolute pointer-events-none"
      style={{ top, left, width: size, height: size, perspective: 800 }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: delay + 0.5 }}
    >
      <motion.div
        className="w-full h-full rounded-full"
        style={{
          border: `1.5px solid ${color}`,
          boxShadow: `0 0 30px ${color}15, inset 0 0 30px ${color}08`,
        }}
        animate={{
          rotateX: [0, 360],
          rotateY: [0, 180],
          opacity: [0.12, 0.2, 0.12],
        }}
        transition={{
          rotateX: { duration: duration, repeat: Infinity, ease: "linear" },
          rotateY: { duration: duration * 1.5, repeat: Infinity, ease: "linear" },
          opacity: { duration: duration * 0.5, repeat: Infinity, ease: "easeInOut" },
        }}
      />
    </motion.div>
  );
}

/* ── Floating geometric shape ── */
function GeoShape({ delay, top, left, size, color, shape }: {
  delay: number; top: string; left: string; size: number; color: string; shape: "triangle" | "diamond" | "hexagon";
}) {
  const paths: Record<string, string> = {
    triangle: "polygon(50% 0%, 0% 100%, 100% 100%)",
    diamond: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
    hexagon: "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)",
  };
  return (
    <motion.div
      className="absolute pointer-events-none"
      style={{ top, left, width: size, height: size, opacity: 0.06 }}
      animate={{
        y: [0, -20, 8, -12, 0],
        x: [0, 12, -8, 6, 0],
        rotate: [0, 90, 180, 270, 360],
        opacity: [0.06, 0.1, 0.04, 0.08, 0.06],
      }}
      transition={{ duration: 25 + delay, repeat: Infinity, ease: "easeInOut" }}
    >
      <div
        className="w-full h-full"
        style={{
          background: color,
          clipPath: paths[shape],
        }}
      />
    </motion.div>
  );
}

/* ── Count-up animation ── */
function AnimatedCount({ target }: { target: number }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const duration = 1200;
    const step = 16;
    const increment = target / (duration / step);
    const timer = setInterval(() => {
      start += increment;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, step);
    return () => clearInterval(timer);
  }, [inView, target]);

  return <span ref={ref}>{count}</span>;
}

/* ── Variants ── */
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.12, delayChildren: 0.15 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 100, damping: 18 } },
};

export default function AnimatedHome({ memberCount }: { memberCount: number }) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden"
      style={{
        background: "radial-gradient(ellipse at 30% 20%, #0d1226 0%, #0a0f1d 40%, #07090f 100%)",
      }}
    >
      {/* Stars */}
      <Stars />

      {/* 3D rotating rings */}
      <RotatingRing delay={0} size={300} color="rgba(251,191,36,0.3)" top="15%" left="70%" duration={30} />
      <RotatingRing delay={2} size={200} color="rgba(99,102,241,0.2)" top="70%" left="10%" duration={25} />
      <RotatingRing delay={4} size={150} color="rgba(236,72,153,0.15)" top="80%" left="80%" duration={20} />

      {/* Floating geometric shapes */}
      <GeoShape delay={0} top="20%" left="8%" size={60} color="hsl(38, 65%, 52%)" shape="triangle" />
      <GeoShape delay={3} top="75%" left="85%" size={45} color="hsl(350, 60%, 65%)" shape="diamond" />
      <GeoShape delay={6} top="85%" left="15%" size={50} color="hsl(150, 30%, 50%)" shape="hexagon" />
      <GeoShape delay={9} top="10%" left="88%" size={35} color="hsl(38, 65%, 52%)" shape="diamond" />

      {/* Warm vignette overlay */}
      <div className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at 50% 40%, rgba(251,191,36,0.03) 0%, transparent 60%), radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.4) 100%)",
        }}
      />

      {/* Content */}
      <motion.div
        className="relative z-10 text-center max-w-2xl mx-auto"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Icon with 3D ring */}
        <motion.div variants={itemVariants} className="relative inline-flex items-center justify-center mb-10">
          <motion.div
            className="absolute rounded-full"
            style={{
              width: 100, height: 100,
              border: "1.5px solid rgba(251,191,36,0.2)",
              boxShadow: "0 0 40px rgba(251,191,36,0.08)",
            }}
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          />
          <motion.div
            className="absolute rounded-full"
            style={{
              width: 80, height: 80,
              border: "1px solid rgba(251,191,36,0.1)",
            }}
            animate={{ rotate: -360 }}
            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
          />
          <motion.div
            className="inline-flex items-center justify-center w-20 h-20 rounded-full"
            style={{
              background: "linear-gradient(135deg, rgba(251,191,36,0.15) 0%, rgba(251,191,36,0.05) 100%)",
              border: "1.5px solid rgba(251,191,36,0.2)",
              boxShadow: "0 8px 40px rgba(251,191,36,0.1), inset 0 1px 0 rgba(251,191,36,0.1)",
              backdropFilter: "blur(12px)",
            }}
            whileHover={{ scale: 1.06 }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
          >
            <TreeDeciduous className="w-10 h-10" style={{ color: "rgba(251,191,36,0.8)" }} />
          </motion.div>
        </motion.div>

        {/* Title */}
        <motion.h1
          variants={itemVariants}
          className="text-5xl md:text-7xl font-bold tracking-tight mb-3"
          style={{
            fontFamily: "Georgia, 'Times New Roman', serif",
            background: "linear-gradient(135deg, #e8edf5 0%, #f5d37d 50%, #e8edf5 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          Doulatpara
        </motion.h1>
        <motion.p
          variants={itemVariants}
          className="text-xl md:text-2xl font-light mb-2"
          style={{ color: "rgba(148,163,184,0.8)", fontFamily: "Georgia, serif" }}
        >
          Family Tree
        </motion.p>

        {/* Divider */}
        <motion.div variants={itemVariants} className="flex items-center justify-center gap-3 my-8">
          <motion.div
            className="h-px w-16"
            style={{ background: "linear-gradient(90deg, transparent, rgba(251,191,36,0.4), transparent)" }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.8, delay: 0.8, ease: "easeOut" }}
          />
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.9 }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(251,191,36,0.6)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 14c1.5-2.5 2-5 2-5.5a5.5 5.5 0 0 0-11 0c0 .5.5 3 2 5.5" />
              <path d="M12 21c-2.5-3-5-6-5-8.5a5 5 0 0 1 10 0c0 2.5-2.5 5.5-5 8.5z" />
            </svg>
          </motion.div>
          <motion.div
            className="h-px w-16"
            style={{ background: "linear-gradient(90deg, transparent, rgba(251,191,36,0.4), transparent)" }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.8, delay: 0.8, ease: "easeOut" }}
          />
        </motion.div>

        <motion.p
          variants={itemVariants}
          className="text-lg mb-12 leading-relaxed"
          style={{ color: "rgba(148,163,184,0.7)" }}
        >
          Discover generations of our family — their stories, connections, and the bonds that tie us together.
        </motion.p>

        {/* Stats */}
        <motion.div variants={itemVariants} className="flex items-center justify-center gap-8 mb-12">
          <motion.div
            className="text-center"
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 200, damping: 12 }}
          >
            <motion.div
              className="text-3xl font-bold"
              style={{ color: "rgba(251,191,36,0.9)" }}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 120, damping: 12, delay: 1.2 }}
            >
              <AnimatedCount target={memberCount} />
            </motion.div>
            <div className="text-sm uppercase tracking-widest mt-1" style={{ color: "rgba(148,163,184,0.6)" }}>
              {memberCount === 1 ? "Member" : "Members"}
            </div>
          </motion.div>
          <motion.div
            className="h-10 w-px"
            style={{ background: "rgba(148,163,184,0.15)" }}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.5, delay: 1.3 }}
          />
          <motion.div
            className="text-center"
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 200, damping: 12 }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 10, delay: 1.4 }}
            >
              <Users className="w-6 h-6 mx-auto mb-1" style={{ color: "rgba(99,102,241,0.7)" }} />
            </motion.div>
            <div className="text-sm uppercase tracking-widest" style={{ color: "rgba(148,163,184,0.6)" }}>
              Family
            </div>
          </motion.div>
        </motion.div>

        {/* CTA */}
        <motion.div
          variants={itemVariants}
          className="flex flex-col sm:flex-row gap-4 justify-center"
        >
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
          >
            <Link
              href="/tree"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-white font-medium text-lg"
              style={{
                background: "linear-gradient(135deg, rgba(251,191,36,0.2) 0%, rgba(251,191,36,0.08) 100%)",
                border: "1.5px solid rgba(251,191,36,0.25)",
                boxShadow: "0 4px 20px rgba(251,191,36,0.12), inset 0 1px 0 rgba(251,191,36,0.1)",
                backdropFilter: "blur(12px)",
              }}
            >
              <TreeDeciduous className="w-5 h-5" style={{ color: "rgba(251,191,36,0.8)" }} />
              Explore the Tree
              <motion.span
                animate={{ x: [0, 4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              >
                <Sparkles className="w-4 h-4 opacity-60" />
              </motion.span>
            </Link>
          </motion.div>
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
          >
            <Link
              href="/admin"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-medium text-lg transition-all"
              style={{
                color: "rgba(148,163,184,0.8)",
                border: "1.5px solid rgba(148,163,184,0.15)",
                background: "rgba(255,255,255,0.03)",
                backdropFilter: "blur(8px)",
              }}
            >
              Admin Dashboard
            </Link>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Scroll indicator */}
      <motion.div
        className="absolute bottom-8 flex flex-col items-center gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.5, duration: 0.8 }}
      >
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          style={{ color: "rgba(148,163,184,0.5)" }}
        >
          <ChevronDown className="w-5 h-5" />
        </motion.div>
      </motion.div>

      {/* Footer */}
      <motion.p
        className="absolute bottom-2 text-sm"
        style={{ color: "rgba(148,163,184,0.3)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.8 }}
      >
        A living record of our shared heritage
      </motion.p>
    </main>
  );
}
