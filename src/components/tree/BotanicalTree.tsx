"use client";

import { useMemo, useRef, useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { TreeData } from "@/lib/tree-layout";
import { convertToBotanical } from "@/lib/botanical-converter";
import type { BotanPerson } from "@/lib/botanical-converter";

/* ── Layout ── */
const CW = 200;
const CH = 84;
const HG = 40;
const VG = 100;
const SPOUSE_OX = CW + 24;

/* ── Types ── */
interface BoxNode {
  id: string; name: string; nameEn: string;
  born: string; died: string; photo: string;
  gender: string; isLiving: boolean;
  spouse: BotanPerson["spouse"];
  children: BoxNode[];
  x: number; y: number; subtreeW: number;
}
interface VisibleNode { node: BoxNode; sibIdx: number }
interface VisibleConn { parent: BoxNode; child: BoxNode; sibIdx: number }

/* ── Helpers ── */
const getInitials = (n: string) =>
  n.split(" ").filter(Boolean).slice(0, 2).map(s => s[0]).join("").toUpperCase();
const year = (d: string) => (d ? d.split("-")[0] : "");
const toBoxNode = (p: BotanPerson): BoxNode =>
  ({ ...p, x: 0, y: 0, subtreeW: 0, children: p.children.map(toBoxNode) });

function subW(n: BoxNode, exp: Set<string>): number {
  if (!exp.has(n.id) || !n.children.length) return CW;
  return Math.max(CW, n.children.reduce((s, c) => s + subW(c, exp), 0) + HG * (n.children.length - 1));
}
function place(n: BoxNode, x: number, y: number, exp: Set<string>) {
  n.subtreeW = subW(n, exp);
  n.x = x + n.subtreeW / 2 - CW / 2;
  n.y = y;
  if (exp.has(n.id) && n.children.length) {
    let cx = x;
    for (const c of n.children) { place(c, cx, y + CH + VG, exp); cx += subW(c, exp) + HG; }
  }
}
function bbox(n: BoxNode, exp: Set<string>, b: { x1: number; y1: number; x2: number; y2: number }) {
  b.x1 = Math.min(b.x1, n.x); b.y1 = Math.min(b.y1, n.y);
  b.x2 = Math.max(b.x2, n.x + CW + (n.spouse ? SPOUSE_OX + CW : 0));
  b.y2 = Math.max(b.y2, n.y + CH);
  if (exp.has(n.id)) n.children.forEach(c => bbox(c, exp, b));
}
function collect(n: BoxNode, exp: Set<string>, nodes: VisibleNode[], conns: VisibleConn[], si = 0) {
  nodes.push({ node: n, sibIdx: si });
  if (exp.has(n.id)) n.children.forEach((c, i) => { conns.push({ parent: n, child: c, sibIdx: i }); collect(c, exp, nodes, conns, i); });
}

/* ── Design tokens ── */
const D = {
  bg: "#07090f",
  cardBg: "#0e1422",
  cardBgHover: "#121a2e",
  border: "rgba(255,255,255,0.07)",
  borderHover: "rgba(255,255,255,0.18)",
  textPrimary: "#e8edf5",
  textSub: "#4a5568",
  textMuted: "#2d3748",
  living: "#10b981",
  livingDim: "rgba(16,185,129,0.18)",
  deceased: "#f59e0b",
  deceasedDim: "rgba(245,158,11,0.18)",
  male: "#60a5fa",
  maleBg: "rgba(96,165,250,0.12)",
  female: "#f472b6",
  femaleBg: "rgba(244,114,182,0.12)",
  neutral: "#94a3b8",
  neutralBg: "rgba(148,163,184,0.1)",
  connIdle: "rgba(255,255,255,0.1)",
  connActive: "#6366f1",
  expandFill: "#1e1b4b",
  expandStroke: "#4f46e5",
};

/* ── Seeded PRNG ── */
function mulberry32(a: number) {
  return function() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ── Starfield particle system ── */
function Starfield() {
  const rng = mulberry32(137);
  const data: { x: number; y: number; r: number; d: number; o: number; ts: number; hue: string }[] = [];
  for (let i = 0; i < 200; i++) {
    data.push({
      x: rng() * 100,
      y: rng() * 100,
      r: rng() * 1.5 + 0.3,
      d: rng() * 60 + 20,
      o: rng() * 0.5 + 0.1,
      ts: rng() * 3 + 2,
      hue: `hsl(${40 + Math.floor(rng() * 20)}, ${30 + Math.floor(rng() * 20)}%, ${70 + Math.floor(rng() * 30)}%)`,
    });
  }

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 0 }}>
      {data.map((s, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.r * 2,
            height: s.r * 2,
            background: s.hue,
            opacity: s.o,
          }}
          animate={{
            opacity: [s.o, s.o * 0.3, s.o],
            scale: [1, 0.7, 1],
          }}
          transition={{
            duration: s.ts,
            repeat: Infinity,
            ease: "easeInOut",
            delay: (i % 199) * 0.01 * s.ts,
          }}
        />
      ))}
    </div>
  );
}

/* ── SVG defs ── */
function TreeDefs() {
  return (
    <defs>
      {/* Backgrounds */}
      <radialGradient id="bg-grad" cx="50%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#0d1226" />
        <stop offset="100%" stopColor="#07090f" />
      </radialGradient>
      <radialGradient id="bg-grad-warm" cx="30%" cy="20%" r="80%">
        <stop offset="0%" stopColor="#1a1030" />
        <stop offset="40%" stopColor="#0d1226" />
        <stop offset="100%" stopColor="#07090f" />
      </radialGradient>

      {/* Card gradient fills */}
      <linearGradient id="card-fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#141c30" />
        <stop offset="100%" stopColor="#0c1220" />
      </linearGradient>
      <linearGradient id="card-fill-hover" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1f2a44" />
        <stop offset="100%" stopColor="#131c30" />
      </linearGradient>
      <linearGradient id="spouse-fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0f1525" />
        <stop offset="100%" stopColor="#090e1a" />
      </linearGradient>

      {/* Accent bars */}
      <linearGradient id="bar-living" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#10b981" />
        <stop offset="100%" stopColor="#059669" stopOpacity={0.6} />
      </linearGradient>
      <linearGradient id="bar-deceased" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#d97706" stopOpacity={0.6} />
      </linearGradient>
      <linearGradient id="bar-neutral" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#6366f1" />
        <stop offset="100%" stopColor="#4338ca" stopOpacity={0.6} />
      </linearGradient>

      {/* Avatar fills */}
      <radialGradient id="av-male" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#3b82f6" />
        <stop offset="100%" stopColor="#1d4ed8" />
      </radialGradient>
      <radialGradient id="av-female" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#ec4899" />
        <stop offset="100%" stopColor="#be185d" />
      </radialGradient>
      <radialGradient id="av-neutral" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#6366f1" />
        <stop offset="100%" stopColor="#4338ca" />
      </radialGradient>

      {/* Connector gradient */}
      <linearGradient id="conn-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#6366f1" stopOpacity={0.5} />
        <stop offset="100%" stopColor="#6366f1" stopOpacity={0.2} />
      </linearGradient>

      {/* Glow filters */}
      <filter id="glow-green" x="-60%" y="-60%" width="220%" height="220%">
        <feDropShadow dx="0" dy="0" stdDeviation="14" floodColor="#10b981" floodOpacity="0.5" />
      </filter>
      <filter id="glow-amber" x="-60%" y="-60%" width="220%" height="220%">
        <feDropShadow dx="0" dy="0" stdDeviation="14" floodColor="#f59e0b" floodOpacity="0.5" />
      </filter>
      <filter id="glow-indigo" x="-60%" y="-60%" width="220%" height="220%">
        <feDropShadow dx="0" dy="0" stdDeviation="12" floodColor="#6366f1" floodOpacity="0.6" />
      </filter>
      <filter id="shadow-card" x="-40%" y="-40%" width="180%" height="180%">
        <feDropShadow dx="0" dy="10" stdDeviation="24" floodColor="#000000" floodOpacity="0.8" />
      </filter>
      <filter id="shadow-card-deep" x="-50%" y="-50%" width="200%" height="200%">
        <feDropShadow dx="0" dy="16" stdDeviation="32" floodColor="#000000" floodOpacity="0.9" />
      </filter>
      <filter id="conn-glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="3" result="blur" />
        <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
  );
}

/* ── Animated connector ── */
function AnimConnector({ parent, child, active, sibIdx }: {
  parent: BoxNode; child: BoxNode; active: boolean; sibIdx: number;
}) {
  const px = parent.x + CW / 2, py = parent.y + CH;
  const cx = child.x + CW / 2, cy = child.y;
  const my = py + VG / 2;
  const d = `M${px},${py} L${px},${my} L${cx},${my} L${cx},${cy}`;
  return (
    <g filter={active ? "url(#conn-glow)" : undefined}>
      <motion.path
        d={d} fill="none"
        stroke={active ? D.connActive : D.connIdle}
        strokeWidth={active ? 2 : 1.5}
        strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        exit={{ pathLength: 0, opacity: 0 }}
        transition={{
          pathLength: { duration: 1.0, delay: sibIdx * 0.12, ease: "easeInOut" },
          opacity: { duration: 0.3, delay: sibIdx * 0.12 },
          stroke: { duration: 0.5 },
        }}
      />
    </g>
  );
}

/* ── Person card ── */
function PersonCard({ node, expanded, hovered, onToggle, onHover, onLeave, onDoubleClick }: {
  node: BoxNode; expanded: boolean; hovered: boolean;
  onToggle: () => void; onHover: () => void; onLeave: () => void; onDoubleClick: () => void;
}) {
  const hasChildren = node.children.length > 0;
  const bar = node.isLiving ? "url(#bar-living)" : "url(#bar-deceased)";
  const glow = hovered ? (node.isLiving ? "url(#glow-green)" : "url(#glow-amber)") : "url(#shadow-card)";
  const glowDeep = hovered ? (node.isLiving ? "url(#glow-green)" : "url(#glow-amber)") : "url(#shadow-card-deep)";
  const avFill = node.gender === "male" ? "url(#av-male)" : node.gender === "female" ? "url(#av-female)" : "url(#av-neutral)";
  const accentColor = node.isLiving ? D.living : D.deceased;

  return (
    <g style={{ cursor: hasChildren ? "pointer" : "default" }}
      onClick={hasChildren ? onToggle : undefined}
      onMouseEnter={onHover} onMouseLeave={onLeave}
      onDoubleClick={onDoubleClick}
      className="tree-card-group">

      {/* 3D depth shadow layer */}
      {hovered && (
        <rect x={-8} y={-8} width={CW + 16} height={CH + 16} rx={16}
          fill="transparent" filter={glowDeep} />
      )}

      {/* Glow / shadow */}
      <rect x={-2} y={-2} width={CW + 4} height={CH + 4} rx={14}
        fill={hovered ? (node.isLiving ? D.livingDim : D.deceasedDim) : "transparent"}
        filter={glow} style={{ transition: "fill 0.5s" }} />

      {/* Card body */}
      <rect width={CW} height={CH} rx={12}
        fill={hovered ? "url(#card-fill-hover)" : "url(#card-fill)"}
        stroke={hovered ? accentColor : D.border}
        strokeWidth={hovered ? 1.5 : 1}
        style={{ transition: "stroke 0.5s, fill 0.4s" }} />

      {/* Inner glow edge on hover */}
      {hovered && (
        <rect x={1.5} y={1.5} width={CW - 3} height={CH - 3} rx={10.5}
          fill="none" stroke={accentColor} strokeWidth={0.5} opacity={0.3} />
      )}

      {/* Subtle top-edge highlight */}
      <rect x={1} y={1} width={CW - 2} height={2} rx={1}
        fill="rgba(255,255,255,0.06)" />

      {/* Left accent bar */}
      <rect x={0} y={0} width={5} height={CH} rx={3} fill={bar} />

      {/* Avatar */}
      {node.photo ? (
        <>
          <clipPath id={`cp-${node.id}`}><circle cx={30} cy={CH / 2} r={20} /></clipPath>
          <image href={node.photo} clipPath={`url(#cp-${node.id})`}
            x={10} y={CH / 2 - 20} width={40} height={40} preserveAspectRatio="xMidYMid slice" />
          <circle cx={30} cy={CH / 2} r={20}
            fill="none" stroke={accentColor} strokeWidth={1.5} opacity={0.5} />
        </>
      ) : (
        <>
          <circle cx={30} cy={CH / 2} r={20}
            fill={avFill} opacity={0.9} />
          <circle cx={30} cy={CH / 2} r={20}
            fill="none" stroke={accentColor} strokeWidth={1} opacity={0.35} />
          <text x={30} y={CH / 2}
            textAnchor="middle" dominantBaseline="central"
            fill="white" fontSize={11} fontWeight={700}
            fontFamily="system-ui,sans-serif"
            style={{ letterSpacing: "0.05em" }}>
            {getInitials(node.name)}
          </text>
        </>
      )}

      {/* Name */}
      <text x={60} y={CH / 2 - 9}
        fill={D.textPrimary} fontSize={12} fontWeight={600}
        fontFamily="'Noto Sans Bengali','Hind Siliguri',system-ui,sans-serif"
        style={{ letterSpacing: "-0.01em" }}>
        {node.name.length > 15 ? node.name.slice(0, 14) + "…" : node.name}
      </text>

      {/* Dates */}
      <text x={60} y={CH / 2 + 8}
        fill={D.textSub} fontSize={10}
        fontFamily="system-ui,sans-serif">
        {year(node.born)}{node.born ? " – " : ""}{year(node.died) || (node.isLiving ? "present" : "")}
      </text>

      {/* Status dot with glow */}
      <circle cx={CW - 14} cy={14} r={4}
        fill={node.isLiving ? D.living : D.deceased}
        filter={hovered ? (node.isLiving ? "url(#glow-green)" : "url(#glow-amber)") : undefined}
        opacity={0.85} />

      {/* Expand toggle */}
      {hasChildren && (
        <g transform={`translate(${CW / 2},${CH + 1})`}>
          <circle r={13} fill={expanded ? "rgba(99,102,241,0.12)" : "rgba(99,102,241,0.08)"}
            filter="url(#glow-indigo)" />
          <circle r={10} fill={D.expandFill}
            stroke={expanded ? "#818cf8" : D.expandStroke} strokeWidth={1.2} />
          <text textAnchor="middle" dominantBaseline="central"
            fill="#a5b4fc" fontSize={14} fontWeight={300}
            fontFamily="system-ui,sans-serif" style={{ pointerEvents: "none" }}>
            {expanded ? "−" : "+"}
          </text>
        </g>
      )}
    </g>
  );
}

/* ── Spouse card ── */
function SpouseCard({ node, dimmed }: { node: BoxNode; dimmed: boolean }) {
  if (!node.spouse) return null;
  const sp = node.spouse;
  return (
    <g opacity={dimmed ? 0.12 : 0.7} transform={`translate(${SPOUSE_OX},0)`}>
      {/* Dashed link with glow */}
      <line x1={-24} y1={CH / 2} x2={0} y2={CH / 2}
        stroke="rgba(99,102,241,0.15)" strokeWidth={1.5} strokeDasharray="5 4" />
      <line x1={-24} y1={CH / 2} x2={0} y2={CH / 2}
        stroke="rgba(99,102,241,0.3)" strokeWidth={0.5} strokeDasharray="5 4"
        filter="url(#conn-glow)" />

      <rect x={0} y={0} width={CW} height={CH} rx={12} fill="url(#spouse-fill)"
        stroke="rgba(255,255,255,0.06)" strokeWidth={1} />
      <rect x={1} y={1} width={CW - 2} height={2} rx={1} fill="rgba(255,255,255,0.04)" />
      <rect x={0} y={0} width={5} height={CH} rx={3} fill="url(#bar-neutral)" />

      {sp.photo ? (
        <>
          <clipPath id={`scp-${node.id}`}><circle cx={30} cy={CH / 2} r={20} /></clipPath>
          <image href={sp.photo} clipPath={`url(#scp-${node.id})`}
            x={10} y={CH / 2 - 20} width={40} height={40} preserveAspectRatio="xMidYMid slice" />
          <circle cx={30} cy={CH / 2} r={20} fill="none" stroke="rgba(99,102,241,0.3)" strokeWidth={1} />
        </>
      ) : (
        <>
          <circle cx={30} cy={CH / 2} r={20} fill="url(#av-neutral)" opacity={0.6} />
          <circle cx={30} cy={CH / 2} r={20} fill="none" stroke="rgba(99,102,241,0.2)" strokeWidth={1} />
          <text x={30} y={CH / 2} textAnchor="middle" dominantBaseline="central"
            fill="white" fontSize={11} fontWeight={700} fontFamily="system-ui,sans-serif">
            {getInitials(sp.name)}
          </text>
        </>
      )}

      <text x={60} y={CH / 2 - 9} fill={D.textPrimary} fontSize={12} fontWeight={600}
        fontFamily="'Noto Sans Bengali','Hind Siliguri',system-ui,sans-serif">
        {sp.name.length > 15 ? sp.name.slice(0, 14) + "…" : sp.name}
      </text>
      <text x={60} y={CH / 2 + 8} fill={D.textSub} fontSize={10} fontFamily="system-ui,sans-serif">
        {year(sp.born)}{sp.born && sp.died ? " – " : ""}{year(sp.died)}
      </text>
    </g>
  );
}

/* ── Detail panel ── */
function DetailPanel({ node, onClose }: { node: BoxNode; onClose: () => void }) {
  const accent = node.isLiving ? D.living : D.deceased;
  return (
    <motion.div
      initial={{ x: 320, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
      exit={{ x: 320, opacity: 0 }}
      transition={{ type: "spring", stiffness: 70, damping: 16 }}
      className="absolute top-0 right-0 h-full z-30 flex flex-col overflow-hidden"
      style={{
        width: 280,
        background: "linear-gradient(180deg, #0d1424 0%, #0a0f1d 100%)",
        borderLeft: "1px solid rgba(255,255,255,0.08)",
        boxShadow: "-8px 0 32px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.04)",
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <span className="text-sm font-semibold" style={{ color: D.textPrimary }}>Member Details</span>
        <button onClick={onClose}
          className="w-7 h-7 flex items-center justify-center rounded-full transition-colors"
          style={{ color: D.textSub, background: "rgba(255,255,255,0.05)" }}>✕</button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Avatar */}
        <div className="flex justify-center pt-2">
          <div className="relative">
            {node.photo ? (
              <img src={node.photo} alt={node.name}
                className="w-20 h-20 rounded-full object-cover"
                style={{ border: `2px solid ${accent}`, boxShadow: `0 0 20px ${accent}40` }} />
            ) : (
              <div className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold"
                style={{
                  background: node.gender === "male" ? "linear-gradient(135deg,#3b82f6,#1d4ed8)" : node.gender === "female" ? "linear-gradient(135deg,#ec4899,#be185d)" : "linear-gradient(135deg,#6366f1,#4338ca)",
                  border: `2px solid ${accent}`,
                  boxShadow: `0 0 24px ${accent}50`,
                  color: "white",
                }}>
                {getInitials(node.name)}
              </div>
            )}
            <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 flex items-center justify-center"
              style={{ background: D.bg, borderColor: accent }}>
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: accent }} />
            </div>
          </div>
        </div>

        {/* Name */}
        <div className="text-center space-y-1">
          <h2 className="font-semibold" style={{ color: D.textPrimary, fontSize: 15, fontFamily: "'Noto Sans Bengali','Hind Siliguri',system-ui,sans-serif" }}>
            {node.name}
          </h2>
          {node.nameEn !== node.name && (
            <p className="text-xs" style={{ color: D.textSub }}>{node.nameEn}</p>
          )}
          <span className="inline-block text-xs px-3 py-1 rounded-full font-medium mt-1"
            style={{ background: node.isLiving ? "rgba(16,185,129,0.15)" : "rgba(245,158,11,0.15)", color: accent }}>
            {node.isLiving ? "● Living" : "Deceased"}
          </span>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-2">
          {node.born && (
            <div className="rounded-lg p-3 text-center" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <p className="text-xs mb-1" style={{ color: D.textSub }}>Born</p>
              <p className="text-sm font-medium" style={{ color: D.textPrimary }}>{node.born}</p>
            </div>
          )}
          {node.died && (
            <div className="rounded-lg p-3 text-center" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <p className="text-xs mb-1" style={{ color: D.textSub }}>Died</p>
              <p className="text-sm font-medium" style={{ color: D.textPrimary }}>{node.died}</p>
            </div>
          )}
        </div>

        {/* Spouse */}
        {node.spouse && (
          <div className="rounded-xl p-4" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <p className="text-xs font-medium mb-2" style={{ color: D.textSub }}>Spouse</p>
            <p className="font-medium" style={{ color: D.textPrimary, fontSize: 13, fontFamily: "'Noto Sans Bengali','Hind Siliguri',system-ui,sans-serif" }}>
              {node.spouse.name}
            </p>
          </div>
        )}

        {/* Children */}
        {node.children.length > 0 && (
          <div className="rounded-xl p-4" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <p className="text-xs font-medium mb-3" style={{ color: D.textSub }}>
              Children <span className="ml-1 px-1.5 py-0.5 rounded text-xs" style={{ background: "rgba(99,102,241,0.2)", color: "#a5b4fc" }}>{node.children.length}</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {node.children.map(c => (
                <span key={c.id} className="text-xs px-2.5 py-1 rounded-full"
                  style={{ background: "rgba(255,255,255,0.06)", color: D.textPrimary, border: "1px solid rgba(255,255,255,0.08)" }}>
                  {c.name.split(" ")[0]}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

/* ── Search ── */
function SearchOverlay({ root, onSelect, onClose }: { root: BoxNode; onSelect: (n: BoxNode) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const results = useMemo(() => {
    if (!q.trim()) return [];
    const lq = q.toLowerCase();
    const flat: BoxNode[] = [];
    const walk = (n: BoxNode) => { flat.push(n); n.children.forEach(walk); };
    walk(root);
    return flat.filter(n => n.name.toLowerCase().includes(lq) || n.nameEn.toLowerCase().includes(lq)).slice(0, 20);
  }, [q, root]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="absolute inset-0 z-40 flex items-start justify-center pt-16"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
      onClick={onClose}>
      <motion.div
        initial={{ y: -20, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: -12, opacity: 0 }}
        transition={{ type: "spring", stiffness: 80, damping: 16 }}
        className="w-96 rounded-2xl overflow-hidden"
        style={{ background: "#0d1424", border: "1px solid rgba(255,255,255,0.1)", boxShadow: "0 24px 80px rgba(0,0,0,0.8)" }}
        onClick={e => e.stopPropagation()}>
        <div className="p-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input ref={ref} type="text" placeholder="Search family members…"
              value={q} onChange={e => setQ(e.target.value)}
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-600"
              style={{ color: D.textPrimary }} />
            <kbd className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: "rgba(255,255,255,0.06)", color: D.textSub }}>ESC</kbd>
          </div>
        </div>
        <AnimatePresence>
          {results.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-h-72 overflow-y-auto">
              {results.map((n, i) => (
                <motion.button key={n.id}
                  initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05, type: "spring", stiffness: 100, damping: 16 }}
                  onClick={() => { onSelect(n); onClose(); }}
                  className="w-full text-left px-4 py-3 flex items-center gap-3 transition-colors"
                  style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.04)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold"
                    style={{
                      background: n.gender === "male" ? "linear-gradient(135deg,#3b82f6,#1d4ed8)" : n.gender === "female" ? "linear-gradient(135deg,#ec4899,#be185d)" : "linear-gradient(135deg,#6366f1,#4338ca)",
                      color: "white",
                    }}>
                    {getInitials(n.name)}
                  </div>
                  <div>
                    <p className="text-sm font-medium" style={{ color: D.textPrimary, fontFamily: "'Noto Sans Bengali','Hind Siliguri',system-ui,sans-serif" }}>{n.name}</p>
                    <p className="text-xs" style={{ color: D.textSub }}>{year(n.born)}{n.born ? " – " : ""}{year(n.died) || (n.isLiving ? "present" : "")}</p>
                  </div>
                  <div className="ml-auto">
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: n.isLiving ? "rgba(16,185,129,0.15)" : "rgba(245,158,11,0.15)", color: n.isLiving ? D.living : D.deceased }}>
                      {n.isLiving ? "living" : "deceased"}
                    </span>
                  </div>
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        {q.trim() && !results.length && (
          <p className="px-5 py-4 text-sm" style={{ color: D.textSub }}>No results for &ldquo;{q}&rdquo;</p>
        )}
      </motion.div>
    </motion.div>
  );
}

/* ── Main ── */
export default function BotanicalTree({ data }: { data: TreeData }) {
  const botan = useMemo(() => convertToBotanical(data), [data]);
  const rootNode = useMemo(() => (botan ? toBoxNode(botan) : null), [botan]);

  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => rootNode ? new Set([rootNode.id]) : new Set()
  );
  const [selectedNode, setSelectedNode] = useState<BoxNode | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const layout = useMemo(() => {
    if (!rootNode) return null;
    const clone = (n: BoxNode): BoxNode => ({ ...n, children: n.children.map(clone) });
    const root = clone(rootNode);
    place(root, 0, 0, expandedIds);
    const b = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
    bbox(root, expandedIds, b);
    return { root, bbox: b };
  }, [rootNode, expandedIds]);

  /* Zoom / pan */
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState({ scale: 1, tx: 0, ty: 0 });
  const zoomRef = useRef(zoom);
  useEffect(() => { zoomRef.current = zoom; }, [zoom]);

  useEffect(() => {
    if (!layout || !containerRef.current) return;
    const { bbox: b } = layout;
    const rect = containerRef.current.getBoundingClientRect();
    const pad = 80;
    const cw = b.x2 - b.x1 + pad * 2, ch = b.y2 - b.y1 + pad * 2;
    const scale = Math.min((rect.width - pad) / Math.max(cw, 300), (rect.height - pad) / Math.max(ch, 200), 1.2);
    setZoom({ scale, tx: rect.width / 2 - ((b.x1 + b.x2) / 2) * scale, ty: rect.height / 2 - ((b.y1 + b.y2) / 2) * scale });
  }, [layout]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const { scale, tx, ty } = zoomRef.current;
    const ns = Math.max(0.1, Math.min(3, scale * (1 - e.deltaY * 0.001)));
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    setZoom({ scale: ns, tx: mx - (mx - tx) * (ns / scale), ty: my - (my - ty) * (ns / scale) });
  }, []);

  /* ── Pan handlers ── */
  const [panning, setPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
      setPanning(true);
      panStart.current = { x: e.clientX, y: e.clientY, tx: zoomRef.current.tx, ty: zoomRef.current.ty };
      e.preventDefault();
    }
  }, []);
  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!panning) return;
    setZoom(z => ({ ...z, tx: panStart.current.tx + e.clientX - panStart.current.x, ty: panStart.current.ty + e.clientY - panStart.current.y }));
  }, [panning]);
  const onMouseUp = useCallback(() => setPanning(false), []);

  /* ── Touch handlers (mobile) ── */
  const touchRef = useRef({ lastDist: 0, lastX: 0, lastY: 0, singleTouch: false });
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      touchRef.current.singleTouch = false;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      touchRef.current.lastDist = Math.sqrt(dx * dx + dy * dy);
    } else if (e.touches.length === 1) {
      touchRef.current.singleTouch = true;
      touchRef.current.lastX = e.touches[0].clientX;
      touchRef.current.lastY = e.touches[0].clientY;
    }
  }, []);
  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (touchRef.current.lastDist > 0) {
        const scaleChange = dist / touchRef.current.lastDist;
        const { scale, tx, ty } = zoomRef.current;
        const ns = Math.max(0.1, Math.min(3, scale * scaleChange));
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
        const my = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
        setZoom({ scale: ns, tx: mx - (mx - tx) * (ns / scale), ty: my - (my - ty) * (ns / scale) });
      }
      touchRef.current.lastDist = dist;
    } else if (e.touches.length === 1 && touchRef.current.singleTouch) {
      const dx = e.touches[0].clientX - touchRef.current.lastX;
      const dy = e.touches[0].clientY - touchRef.current.lastY;
      setZoom(z => ({ ...z, tx: z.tx + dx, ty: z.ty + dy }));
      touchRef.current.lastX = e.touches[0].clientX;
      touchRef.current.lastY = e.touches[0].clientY;
    }
  }, []);
  const onTouchEnd = useCallback(() => { touchRef.current.lastDist = 0; touchRef.current.singleTouch = false; }, []);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "f") { e.preventDefault(); setShowSearch(s => !s); }
      if (e.key === "Escape") { setShowSearch(false); setSelectedNode(null); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const ancestorOf = useMemo(() => {
    if (!hoveredId || !layout) return new Set<string>();
    const set = new Set<string>();
    const find = (n: BoxNode, t: string, path: string[]): boolean => {
      if (n.id === t) { path.forEach(id => set.add(id)); return true; }
      for (const c of n.children) if (find(c, t, [...path, n.id])) return true;
      return false;
    };
    find(layout.root, hoveredId, []);
    set.add(hoveredId);
    return set;
  }, [hoveredId, layout]);

  const toggle = useCallback((id: string) => {
    setExpandedIds(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }, []);

  if (!layout) return (
    <div className="flex items-center justify-center h-full" style={{ background: D.bg }}>
      <p style={{ color: D.textSub }}>No family data.</p>
    </div>
  );

  const visNodes: VisibleNode[] = [], visConns: VisibleConn[] = [];
  collect(layout.root, expandedIds, visNodes, visConns);
  const { scale, tx, ty } = zoom;

  return (
    <div ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none perspective-1000"
      style={{ background: D.bg, cursor: panning ? "grabbing" : "grab" }}
      onWheel={handleWheel}
      onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp}
      onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>

      {/* Starfield background */}
      <Starfield />

      <svg width="100%" height="100%" style={{ display: "block", position: "absolute", inset: 0 }}>
        <TreeDefs />
        <rect width="100%" height="100%" fill="url(#bg-grad-warm)" />

        <g transform={`translate(${tx.toFixed(1)},${ty.toFixed(1)}) scale(${scale})`}
          className="preserve-3d">

          {/* Connectors */}
          <AnimatePresence>
            {visConns.map(({ parent, child, sibIdx }) => (
              <AnimConnector key={`c-${parent.id}-${child.id}`}
                parent={parent} child={child}
                active={hoveredId !== null && ancestorOf.has(child.id)}
                sibIdx={sibIdx} />
            ))}
          </AnimatePresence>

          {/* Cards */}
          <AnimatePresence>
            {visNodes.map(({ node: n, sibIdx }) => {
              const dimmed = hoveredId !== null && !ancestorOf.has(n.id);
              const hovered = hoveredId === n.id;
              return (
                <motion.g
                  key={n.id}
                  initial={{ opacity: 0, x: n.x, y: n.y - 40, scale: 0.85 }}
                  animate={{
                    opacity: dimmed ? 0.18 : 1,
                    x: n.x,
                    y: hovered ? n.y - 6 : n.y,
                    scale: hovered ? 1.04 : 1,
                  }}
                  exit={{ opacity: 0, scale: 0.82, x: n.x, y: n.y - 24 }}
                  transition={{
                    type: "spring", stiffness: 55, damping: 14,
                    delay: sibIdx * 0.14,
                    opacity: { duration: 0.5, delay: sibIdx * 0.14 },
                    scale: { type: "spring", stiffness: 80, damping: 16 },
                  }}
                  className="card-depth"
                  style={{ filter: dimmed ? "blur(0.5px)" : "none", transition: "filter 0.4s" }}
                >
                  <SpouseCard node={n} dimmed={dimmed} />
                  <PersonCard node={n} expanded={expandedIds.has(n.id)} hovered={hovered}
                    onToggle={() => toggle(n.id)}
                    onHover={() => setHoveredId(n.id)}
                    onLeave={() => setHoveredId(null)}
                    onDoubleClick={() => setSelectedNode(n)} />
                </motion.g>
              );
            })}
          </AnimatePresence>

        </g>
      </svg>

      {/* Zoom label */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="absolute bottom-4 left-[52px] text-[10px] font-medium px-2.5 py-1.5 rounded-lg"
        style={{ background: "rgba(255,255,255,0.08)", color: D.textSub, border: "1px solid rgba(255,255,255,0.1)", backdropFilter: "blur(8px)" }}>
        {Math.round(scale * 100)}%
      </motion.div>

      {/* Search button */}
      <motion.button
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.3, type: "spring", stiffness: 100, damping: 16 }}
        onClick={() => setShowSearch(true)}
        className="absolute top-4 left-4 z-20 flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all hover:scale-105 active:scale-95"
        style={{ background: "rgba(255,255,255,0.06)", color: "#94a3b8", border: "1px solid rgba(255,255,255,0.1)", backdropFilter: "blur(12px)" }}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <span className="hidden sm:inline">Search</span>
        <kbd className="text-[9px] px-1.5 py-0.5 rounded" style={{ background: "rgba(255,255,255,0.06)", color: "#475569" }}>⌘F</kbd>
      </motion.button>

      {/* Zoom controls */}
      <motion.div
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.5, type: "spring", stiffness: 100, damping: 16 }}
        className="absolute bottom-4 left-4 z-20 flex flex-col gap-1.5">
        {["+", "−"].map((label, i) => (
          <button key={label}
            onClick={() => setZoom(z => ({ ...z, scale: i === 0 ? Math.min(3, z.scale * 1.25) : Math.max(0.1, z.scale / 1.25) }))}
            className="w-9 h-9 flex items-center justify-center rounded-xl text-sm font-light transition-all hover:scale-110 active:scale-90"
            style={{ background: "rgba(255,255,255,0.06)", color: "#94a3b8", border: "1px solid rgba(255,255,255,0.08)", backdropFilter: "blur(12px)" }}>
            {label}
          </button>
        ))}
      </motion.div>

      {/* Responsive hint for mobile */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        className="absolute bottom-4 right-4 z-20 sm:hidden"
        style={{ background: "rgba(255,255,255,0.08)", color: "#64748b", border: "1px solid rgba(255,255,255,0.08)", backdropFilter: "blur(8px)", borderRadius: 8, padding: "6px 10px", fontSize: 10 }}
      >
        Pinch to zoom · drag to pan
      </motion.div>

      <AnimatePresence>
        {selectedNode && <DetailPanel key={selectedNode.id} node={selectedNode} onClose={() => setSelectedNode(null)} />}
      </AnimatePresence>
      <AnimatePresence>
        {showSearch && (
          <SearchOverlay root={layout.root}
            onSelect={n => {
              setSelectedNode(n);
              const rect = containerRef.current?.getBoundingClientRect();
              if (rect) { const s = zoomRef.current.scale; setZoom({ scale: Math.max(s, 0.7), tx: rect.width / 2 - (n.x + CW / 2) * s, ty: rect.height / 2 - (n.y + CH / 2) * s }); }
            }}
            onClose={() => setShowSearch(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
