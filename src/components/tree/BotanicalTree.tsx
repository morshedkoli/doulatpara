"use client";

import { useMemo, useRef, useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import type { TreeData } from "@/lib/tree-layout";
import { convertToBotanical } from "@/lib/botanical-converter";
import type { BotanPerson } from "@/lib/botanical-converter";

/* ── Layout constants ── */
const CW = 210;   // card width
const CH = 88;    // card height
const HG = 36;    // horizontal gap between siblings
const VG = 96;    // vertical gap (parent to child)
const SPOUSE_OX = CW + 22;

/* ── Types ── */
interface BoxNode {
  id: string; name: string; nameEn: string;
  born: string; died: string; photo: string;
  gender: string; isLiving: boolean;
  spouse: BotanPerson["spouse"];
  children: BoxNode[];
  x: number; y: number; subtreeW: number;
}
interface VisibleNode  { node: BoxNode; sibIdx: number }
interface VisibleConn  { parent: BoxNode; child: BoxNode; sibIdx: number }

/* ── Pure helpers ── */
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
  if (exp.has(n.id)) n.children.forEach((c, i) => {
    conns.push({ parent: n, child: c, sibIdx: i });
    collect(c, exp, nodes, conns, i);
  });
}

/* ── Design tokens — clean light theme ── */
const D = {
  bg:            "#f7f6f3",
  cardBg:        "#ffffff",
  border:        "#e8e2da",
  borderHover:   "#c9bfb2",
  textPrimary:   "#1c1917",
  textSub:       "#78716c",
  textMuted:     "#a8a29e",
  male:          "#2563eb",
  maleBg:        "#eff6ff",
  female:        "#c026d3",
  femaleBg:      "#fdf4ff",
  neutral:       "#78716c",
  neutralBg:     "#f5f5f4",
  connColor:     "#d4cfc6",
  connActive:    "#2563eb",
  living:        "#16a34a",
  deceased:      "#b45309",
  expandFill:    "#f0ede8",
  expandStroke:  "#c7bfb4",
};

/* ── SVG Defs ── */
function TreeDefs() {
  return (
    <defs>
      <filter id="cs" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="2" stdDeviation="5" floodColor="#1c1917" floodOpacity="0.07" />
      </filter>
      <filter id="cs-h" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="6" stdDeviation="16" floodColor="#1c1917" floodOpacity="0.12" />
      </filter>
      <radialGradient id="av-m" cx="35%" cy="30%" r="65%">
        <stop offset="0%" stopColor="#93c5fd" />
        <stop offset="100%" stopColor="#1d4ed8" />
      </radialGradient>
      <radialGradient id="av-f" cx="35%" cy="30%" r="65%">
        <stop offset="0%" stopColor="#e879f9" />
        <stop offset="100%" stopColor="#a21caf" />
      </radialGradient>
      <radialGradient id="av-n" cx="35%" cy="30%" r="65%">
        <stop offset="0%" stopColor="#d6d3d1" />
        <stop offset="100%" stopColor="#78716c" />
      </radialGradient>
    </defs>
  );
}

/* ── Connector between parent and child ── */
function Connector({ parent, child, active, sibIdx }: {
  parent: BoxNode; child: BoxNode; active: boolean; sibIdx: number;
}) {
  const px = parent.x + CW / 2;
  const py = parent.y + CH;
  const cx = child.x + CW / 2;
  const cy = child.y;
  const my = py + VG / 2;
  const d = `M${px},${py} V${my} H${cx} V${cy}`;

  return (
    <motion.path
      d={d} fill="none"
      stroke={active ? D.connActive : D.connColor}
      strokeWidth={active ? 2 : 1.5}
      strokeLinecap="round" strokeLinejoin="round"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      exit={{ pathLength: 0, opacity: 0 }}
      transition={{
        pathLength: { duration: 0.55, delay: sibIdx * 0.07, ease: "easeInOut" },
        opacity:    { duration: 0.2,  delay: sibIdx * 0.07 },
        stroke:     { duration: 0.25 },
      }}
    />
  );
}

/* ── Person card (SVG) ── */
function PersonCard({ node, expanded, hovered, onToggle, onHover, onLeave, onOpen }: {
  node: BoxNode; expanded: boolean; hovered: boolean;
  onToggle: () => void; onHover: () => void; onLeave: () => void; onOpen: () => void;
}) {
  const hasKids = node.children.length > 0;
  const gc = node.gender === "male" ? D.male : node.gender === "female" ? D.female : D.neutral;
  const avFill = node.gender === "male" ? "url(#av-m)" : node.gender === "female" ? "url(#av-f)" : "url(#av-n)";

  const borderColor = hovered ? gc : expanded ? `${gc}80` : D.border;

  return (
    <g
      style={{ cursor: "pointer" }}
      onClick={hasKids ? onToggle : onOpen}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      onDoubleClick={onOpen}
    >
      {/* Shadow rect */}
      <rect width={CW} height={CH} rx={12} fill="transparent"
        filter={hovered ? "url(#cs-h)" : "url(#cs)"} />

      {/* Card background */}
      <rect width={CW} height={CH} rx={12}
        fill={D.cardBg}
        stroke={borderColor}
        strokeWidth={hovered ? 1.5 : 1}
        style={{ transition: "stroke 0.2s, stroke-width 0.2s" }} />

      {/* Top accent stripe */}
      <rect x={0} y={0} width={CW} height={3} rx={1.5} fill={gc}
        opacity={expanded ? 1 : hovered ? 0.75 : 0.45}
        style={{ transition: "opacity 0.2s" }} />

      {/* Avatar */}
      {node.photo ? (
        <>
          <clipPath id={`cp-${node.id}`}><circle cx={29} cy={CH / 2} r={20} /></clipPath>
          <image
            href={node.photo}
            x={9} y={CH / 2 - 20} width={40} height={40}
            clipPath={`url(#cp-${node.id})`}
            preserveAspectRatio="xMidYMid slice"
          />
          <circle cx={29} cy={CH / 2} r={20} fill="none"
            stroke={gc} strokeWidth={1.5} opacity={0.35} />
        </>
      ) : (
        <>
          <circle cx={29} cy={CH / 2} r={20} fill={avFill} />
          <text x={29} y={CH / 2} textAnchor="middle" dominantBaseline="central"
            fill="white" fontSize={11} fontWeight={700}
            fontFamily="system-ui,-apple-system,sans-serif"
            style={{ letterSpacing: "0.04em" }}>
            {getInitials(node.name)}
          </text>
        </>
      )}

      {/* Living status dot */}
      <circle cx={CW - 13} cy={13} r={4}
        fill={node.isLiving ? D.living : D.deceased}
        opacity={0.85} />

      {/* Name */}
      <text
        x={60} y={CH / 2 - 11}
        fill={D.textPrimary} fontSize={12.5} fontWeight={600}
        fontFamily="'Noto Sans Bengali','Hind Siliguri',system-ui,sans-serif"
        style={{ letterSpacing: "-0.01em" }}>
        {node.name.length > 14 ? node.name.slice(0, 13) + "…" : node.name}
      </text>

      {/* Years */}
      <text x={60} y={CH / 2 + 5}
        fill={D.textSub} fontSize={10}
        fontFamily="system-ui,-apple-system,sans-serif">
        {year(node.born)}{node.born && (node.died || node.isLiving) ? " – " : ""}{year(node.died) || (node.isLiving ? "present" : "")}
      </text>

      {/* Gender label */}
      <text x={60} y={CH / 2 + 18}
        fill={gc} fontSize={9} fontWeight={500} opacity={0.7}
        fontFamily="system-ui,-apple-system,sans-serif">
        {node.gender === "male" ? "Male" : node.gender === "female" ? "Female" : ""}
      </text>

      {/* Expand / collapse toggle */}
      {hasKids && (
        <g transform={`translate(${CW / 2},${CH + 1})`} style={{ cursor: "pointer" }}>
          <circle r={12}
            fill={expanded ? gc : D.expandFill}
            stroke={expanded ? "none" : D.expandStroke}
            strokeWidth={1} />
          <text textAnchor="middle" dominantBaseline="central"
            fill={expanded ? "white" : D.textSub}
            fontSize={14} fontWeight={300}
            fontFamily="system-ui,-apple-system,sans-serif"
            style={{ pointerEvents: "none", userSelect: "none" }}>
            {expanded ? "−" : "+"}
          </text>
          {/* Child count badge */}
          {!expanded && (
            <text x={16} y={0} textAnchor="start" dominantBaseline="central"
              fill={D.textMuted} fontSize={9}
              fontFamily="system-ui,-apple-system,sans-serif">
              {node.children.length}
            </text>
          )}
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
    <g opacity={dimmed ? 0.12 : 0.6} transform={`translate(${SPOUSE_OX},0)`}>
      {/* Marriage link */}
      <line x1={-22} y1={CH / 2} x2={0} y2={CH / 2}
        stroke="#d6b4b4" strokeWidth={1.5} strokeDasharray="4 3" />
      <circle cx={-22} cy={CH / 2} r={3} fill="#d6b4b4" opacity={0.6} />

      <rect width={CW} height={CH} rx={12} fill="transparent" filter="url(#cs)" />
      <rect width={CW} height={CH} rx={12} fill={D.cardBg}
        stroke="#f0e4e4" strokeWidth={1} />
      <rect x={0} y={0} width={CW} height={3} rx={1.5}
        fill={D.female} opacity={0.35} />

      {sp.photo ? (
        <>
          <clipPath id={`scp-${node.id}`}><circle cx={29} cy={CH / 2} r={20} /></clipPath>
          <image href={sp.photo} x={9} y={CH / 2 - 20} width={40} height={40}
            clipPath={`url(#scp-${node.id})`} preserveAspectRatio="xMidYMid slice" />
        </>
      ) : (
        <>
          <circle cx={29} cy={CH / 2} r={20} fill="url(#av-f)" opacity={0.45} />
          <text x={29} y={CH / 2} textAnchor="middle" dominantBaseline="central"
            fill="white" fontSize={11} fontWeight={700} fontFamily="system-ui,sans-serif">
            {getInitials(sp.name)}
          </text>
        </>
      )}

      <text x={60} y={CH / 2 - 7} fill={D.textPrimary} fontSize={12}
        fontFamily="'Noto Sans Bengali','Hind Siliguri',system-ui,sans-serif" fontWeight={500}>
        {sp.name.length > 14 ? sp.name.slice(0, 13) + "…" : sp.name}
      </text>
      <text x={60} y={CH / 2 + 9} fill={D.textSub} fontSize={9.5}
        fontFamily="system-ui,sans-serif">
        {year(sp.born)}{sp.born && sp.died ? " – " : ""}{year(sp.died)}
      </text>
    </g>
  );
}

/* ── Detail side panel ── */
function DetailPanel({ node, onClose }: { node: BoxNode; onClose: () => void }) {
  const gc = node.gender === "male" ? D.male : node.gender === "female" ? D.female : D.neutral;

  return (
    <motion.div
      initial={{ x: 300, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 300, opacity: 0 }}
      transition={{ type: "spring", stiffness: 90, damping: 20 }}
      className="absolute top-0 right-0 h-full z-30 flex flex-col overflow-hidden"
      style={{
        width: 272,
        background: "#ffffff",
        borderLeft: "1px solid #e8e2da",
        boxShadow: "-4px 0 28px rgba(28,25,23,0.07)",
      }}
    >
      {/* Accent top bar */}
      <div style={{ height: 3, background: gc, flexShrink: 0 }} />

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 flex-shrink-0"
        style={{ borderBottom: "1px solid #f0ede8" }}>
        <span className="text-xs font-semibold uppercase tracking-wider"
          style={{ color: D.textMuted }}>Member Details</span>
        <button onClick={onClose}
          className="w-7 h-7 flex items-center justify-center rounded-lg text-sm hover:bg-stone-100 transition-colors"
          style={{ color: D.textSub }}>✕</button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        {/* Avatar + name hero */}
        <div className="flex flex-col items-center px-5 pt-6 pb-5"
          style={{ background: "linear-gradient(180deg,#fafaf9 0%,#ffffff 100%)" }}>
          <div className="relative mb-3">
            {node.photo ? (
              <Image src={node.photo} alt={node.name}
                width={72} height={72}
                className="rounded-full object-cover"
                style={{ border: `2.5px solid ${gc}30` }} />
            ) : (
              <svg width={72} height={72}>
                <defs>
                  <radialGradient id="dpav-m" cx="35%" cy="30%" r="65%">
                    <stop offset="0%" stopColor="#93c5fd" /><stop offset="100%" stopColor="#1d4ed8" />
                  </radialGradient>
                  <radialGradient id="dpav-f" cx="35%" cy="30%" r="65%">
                    <stop offset="0%" stopColor="#e879f9" /><stop offset="100%" stopColor="#a21caf" />
                  </radialGradient>
                  <radialGradient id="dpav-n" cx="35%" cy="30%" r="65%">
                    <stop offset="0%" stopColor="#d6d3d1" /><stop offset="100%" stopColor="#78716c" />
                  </radialGradient>
                </defs>
                <circle cx={36} cy={36} r={36}
                  fill={node.gender === "male" ? "url(#dpav-m)" : node.gender === "female" ? "url(#dpav-f)" : "url(#dpav-n)"} />
                <text x={36} y={36} textAnchor="middle" dominantBaseline="central"
                  fill="white" fontSize={20} fontWeight={700} fontFamily="system-ui,sans-serif">
                  {getInitials(node.name)}
                </text>
              </svg>
            )}
            {/* Status badge */}
            <div className="absolute -bottom-1 -right-1 flex items-center justify-center w-5 h-5 rounded-full border-2 border-white"
              style={{ background: node.isLiving ? D.living : D.deceased }}>
              <div className="w-2 h-2 rounded-full bg-white opacity-90" />
            </div>
          </div>

          <h2 className="font-semibold text-center leading-snug"
            style={{ fontSize: 14, color: D.textPrimary, fontFamily: "'Noto Sans Bengali','Hind Siliguri',system-ui,sans-serif" }}>
            {node.name}
          </h2>
          {node.nameEn && node.nameEn !== node.name && (
            <p className="text-xs mt-0.5 text-center" style={{ color: D.textSub }}>{node.nameEn}</p>
          )}
          <span className="mt-2 inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-medium"
            style={{
              background: node.isLiving ? "#f0fdf4" : "#fefce8",
              color: node.isLiving ? D.living : D.deceased,
            }}>
            <span className="w-1.5 h-1.5 rounded-full inline-block"
              style={{ background: node.isLiving ? D.living : D.deceased }} />
            {node.isLiving ? "Living" : "Deceased"}
          </span>
        </div>

        {/* Info cards */}
        <div className="px-4 pb-5 space-y-3">
          {/* Dates row */}
          {(node.born || node.died) && (
            <div className="grid grid-cols-2 gap-2">
              {node.born && (
                <div className="rounded-xl p-3" style={{ background: "#f9f8f6", border: "1px solid #e8e2da" }}>
                  <p className="text-[10px] font-medium uppercase tracking-wider mb-1" style={{ color: D.textMuted }}>Born</p>
                  <p className="text-sm font-semibold" style={{ color: D.textPrimary }}>{node.born}</p>
                </div>
              )}
              {node.died && (
                <div className="rounded-xl p-3" style={{ background: "#f9f8f6", border: "1px solid #e8e2da" }}>
                  <p className="text-[10px] font-medium uppercase tracking-wider mb-1" style={{ color: D.textMuted }}>Died</p>
                  <p className="text-sm font-semibold" style={{ color: D.textPrimary }}>{node.died}</p>
                </div>
              )}
            </div>
          )}

          {/* Spouse */}
          {node.spouse && (
            <div className="rounded-xl p-3.5" style={{ background: "#fdf7f7", border: "1px solid #f5e4e4" }}>
              <p className="text-[10px] font-medium uppercase tracking-wider mb-1.5" style={{ color: D.textMuted }}>Spouse</p>
              <p className="text-sm font-medium" style={{ color: D.textPrimary, fontFamily: "'Noto Sans Bengali','Hind Siliguri',system-ui,sans-serif" }}>
                {node.spouse.name}
              </p>
              {(node.spouse.born || node.spouse.died) && (
                <p className="text-xs mt-0.5" style={{ color: D.textSub }}>
                  {year(node.spouse.born)}{node.spouse.born ? " – " : ""}{year(node.spouse.died)}
                </p>
              )}
            </div>
          )}

          {/* Children list */}
          {node.children.length > 0 && (
            <div className="rounded-xl p-3.5" style={{ background: "#f9f8f6", border: "1px solid #e8e2da" }}>
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-[10px] font-medium uppercase tracking-wider" style={{ color: D.textMuted }}>Children</p>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                  style={{ background: `${gc}15`, color: gc }}>
                  {node.children.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {node.children.map(c => (
                  <span key={c.id}
                    className="text-xs px-2.5 py-1 rounded-full"
                    style={{ background: "#ffffff", color: D.textSub, border: "1px solid #e8e2da" }}>
                    {c.name.split(" ")[0]}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Click hint */}
          <p className="text-[10px] text-center pt-1" style={{ color: D.textMuted }}>
            Double-click a card to view details
          </p>
        </div>
      </div>
    </motion.div>
  );
}

/* ── Search overlay ── */
function SearchOverlay({ root, onSelect, onClose }: {
  root: BoxNode; onSelect: (n: BoxNode) => void; onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const results = useMemo(() => {
    if (!q.trim()) return [];
    const lq = q.toLowerCase();
    const flat: BoxNode[] = [];
    const walk = (n: BoxNode) => { flat.push(n); n.children.forEach(walk); };
    walk(root);
    return flat.filter(n =>
      n.name.toLowerCase().includes(lq) ||
      n.nameEn.toLowerCase().includes(lq)
    ).slice(0, 20);
  }, [q, root]);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="absolute inset-0 z-40 flex items-start justify-center pt-16 px-4"
      style={{ background: "rgba(28,25,23,0.25)", backdropFilter: "blur(3px)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: -12, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: -8, opacity: 0 }}
        transition={{ type: "spring", stiffness: 120, damping: 18 }}
        className="w-full max-w-md rounded-2xl overflow-hidden"
        style={{
          background: "#ffffff",
          border: "1px solid #e8e2da",
          boxShadow: "0 20px 64px rgba(28,25,23,0.18)",
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="p-3.5" style={{ borderBottom: "1px solid #f5f0eb" }}>
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl"
            style={{ background: "#f7f6f3", border: "1px solid #e8e2da" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="#a8a29e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              placeholder="Search family members…"
              value={q}
              onChange={e => setQ(e.target.value)}
              className="flex-1 bg-transparent text-sm outline-none"
              style={{ color: D.textPrimary, fontFamily: "system-ui,-apple-system,sans-serif" }}
            />
            <button onClick={onClose}
              className="text-xs px-2 py-0.5 rounded-lg hover:bg-stone-100 transition-colors"
              style={{ color: D.textMuted, border: "1px solid #e8e2da" }}>ESC</button>
          </div>
        </div>

        {/* Results */}
        <AnimatePresence>
          {results.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="max-h-72 overflow-y-auto">
              {results.map((n, i) => {
                const gc = n.gender === "male" ? D.male : n.gender === "female" ? D.female : D.neutral;
                const gBg = n.gender === "male" ? D.maleBg : n.gender === "female" ? D.femaleBg : D.neutralBg;
                return (
                  <motion.button
                    key={n.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04, type: "spring", stiffness: 120, damping: 18 }}
                    onClick={() => { onSelect(n); onClose(); }}
                    className="w-full text-left px-4 py-3 flex items-center gap-3 transition-colors hover:bg-stone-50"
                    style={{ borderBottom: "1px solid #f7f4f0" }}
                  >
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold"
                      style={{ background: gBg, color: gc }}>
                      {getInitials(n.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate"
                        style={{ color: D.textPrimary, fontFamily: "'Noto Sans Bengali','Hind Siliguri',system-ui,sans-serif" }}>
                        {n.name}
                      </p>
                      <p className="text-xs" style={{ color: D.textSub }}>
                        {year(n.born)}{n.born ? " – " : ""}{year(n.died) || (n.isLiving ? "present" : "")}
                      </p>
                    </div>
                    <span className="ml-auto flex-shrink-0 text-[10px] px-2 py-0.5 rounded-full font-medium"
                      style={{
                        background: n.isLiving ? "#f0fdf4" : "#fefce8",
                        color: n.isLiving ? D.living : D.deceased,
                      }}>
                      {n.isLiving ? "Living" : "Deceased"}
                    </span>
                  </motion.button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {q.trim() && !results.length && (
          <p className="px-5 py-5 text-sm text-center" style={{ color: D.textSub }}>
            No results for &ldquo;{q}&rdquo;
          </p>
        )}

        {!q.trim() && (
          <p className="px-5 py-4 text-xs text-center" style={{ color: D.textMuted }}>
            Type a name to search…
          </p>
        )}
      </motion.div>
    </motion.div>
  );
}

/* ── Main BotanicalTree component ── */
export default function BotanicalTree({ data }: { data: TreeData }) {
  const botan = useMemo(() => convertToBotanical(data), [data]);
  const rootNode = useMemo(() => (botan ? toBoxNode(botan) : null), [botan]);

  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => (rootNode ? new Set([rootNode.id]) : new Set())
  );
  const [selectedNode, setSelectedNode] = useState<BoxNode | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  /* Layout */
  const layout = useMemo(() => {
    if (!rootNode) return null;
    const clone = (n: BoxNode): BoxNode => ({ ...n, children: n.children.map(clone) });
    const root = clone(rootNode);
    place(root, 0, 0, expandedIds);
    const b = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
    bbox(root, expandedIds, b);
    return { root, bbox: b };
  }, [rootNode, expandedIds]);

  /* Viewport */
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState({ scale: 1, tx: 0, ty: 0 });
  const zoomRef = useRef(zoom);
  useEffect(() => { zoomRef.current = zoom; }, [zoom]);

  /* Auto-fit on layout change */
  useEffect(() => {
    if (!layout || !containerRef.current) return;
    const { bbox: b } = layout;
    const rect = containerRef.current.getBoundingClientRect();
    const pad = 80;
    const cw = b.x2 - b.x1 + pad * 2;
    const ch = b.y2 - b.y1 + pad * 2;
    const scale = Math.min(
      (rect.width - pad) / Math.max(cw, 1),
      (rect.height - pad) / Math.max(ch, 1),
      1.4
    );
    setZoom({
      scale,
      tx: rect.width / 2 - ((b.x1 + b.x2) / 2) * scale,
      ty: rect.height / 2 - ((b.y1 + b.y2) / 2) * scale,
    });
  }, [layout]);

  /* Wheel zoom */
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const { scale, tx, ty } = zoomRef.current;
    const ns = Math.max(0.1, Math.min(3.5, scale * (1 - e.deltaY * 0.001)));
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    setZoom({ scale: ns, tx: mx - (mx - tx) * (ns / scale), ty: my - (my - ty) * (ns / scale) });
  }, []);

  /* Pan (middle-click or shift+drag) */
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
    setZoom(z => ({
      ...z,
      tx: panStart.current.tx + e.clientX - panStart.current.x,
      ty: panStart.current.ty + e.clientY - panStart.current.y,
    }));
  }, [panning]);
  const onMouseUp = useCallback(() => setPanning(false), []);

  /* Touch pan & pinch zoom */
  const touchRef = useRef({ lastDist: 0, lastX: 0, lastY: 0, single: false });
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      touchRef.current.single = false;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      touchRef.current.lastDist = Math.sqrt(dx * dx + dy * dy);
    } else {
      touchRef.current.single = true;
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
        const { scale, tx, ty } = zoomRef.current;
        const ns = Math.max(0.1, Math.min(3.5, scale * dist / touchRef.current.lastDist));
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
        const my = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
        setZoom({ scale: ns, tx: mx - (mx - tx) * (ns / scale), ty: my - (my - ty) * (ns / scale) });
      }
      touchRef.current.lastDist = dist;
    } else if (e.touches.length === 1 && touchRef.current.single) {
      const dx = e.touches[0].clientX - touchRef.current.lastX;
      const dy = e.touches[0].clientY - touchRef.current.lastY;
      setZoom(z => ({ ...z, tx: z.tx + dx, ty: z.ty + dy }));
      touchRef.current.lastX = e.touches[0].clientX;
      touchRef.current.lastY = e.touches[0].clientY;
    }
  }, []);
  const onTouchEnd = useCallback(() => {
    touchRef.current.lastDist = 0; touchRef.current.single = false;
  }, []);

  /* Keyboard shortcuts */
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "f") { e.preventDefault(); setShowSearch(s => !s); }
      if (e.key === "Escape") { setShowSearch(false); setSelectedNode(null); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  /* Ancestor highlight */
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
    setExpandedIds(prev => {
      const n = new Set(prev);
      if (n.has(id)) { n.delete(id); } else { n.add(id); }
      return n;
    });
  }, []);

  if (!layout) return (
    <div className="flex items-center justify-center h-full" style={{ background: D.bg }}>
      <p style={{ color: D.textSub }}>No family data available.</p>
    </div>
  );

  const visNodes: VisibleNode[] = [];
  const visConns: VisibleConn[] = [];
  collect(layout.root, expandedIds, visNodes, visConns);
  const { scale, tx, ty } = zoom;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none"
      style={{ background: D.bg, cursor: panning ? "grabbing" : "default" }}
      onWheel={handleWheel}
      onMouseDown={onMouseDown} onMouseMove={onMouseMove}
      onMouseUp={onMouseUp} onMouseLeave={onMouseUp}
      onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
    >
      {/* Dot-grid background */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ opacity: 0.5 }}>
        <defs>
          <pattern id="bg-dots" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="0.9" fill="#c8c0b4" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bg-dots)" />
      </svg>

      {/* Tree SVG canvas */}
      <svg width="100%" height="100%"
        style={{ display: "block", position: "absolute", inset: 0 }}>
        <TreeDefs />
        <g transform={`translate(${tx.toFixed(1)},${ty.toFixed(1)}) scale(${scale.toFixed(4)})`}>
          {/* Connection lines */}
          <AnimatePresence>
            {visConns.map(({ parent, child, sibIdx }) => (
              <Connector
                key={`cn-${parent.id}-${child.id}`}
                parent={parent} child={child}
                active={hoveredId !== null && ancestorOf.has(child.id)}
                sibIdx={sibIdx}
              />
            ))}
          </AnimatePresence>

          {/* Person cards */}
          <AnimatePresence>
            {visNodes.map(({ node: n, sibIdx }) => {
              const dimmed = hoveredId !== null && !ancestorOf.has(n.id);
              const hovered = hoveredId === n.id;
              return (
                <motion.g
                  key={n.id}
                  initial={{ opacity: 0, y: n.y - 24, x: n.x, scale: 0.88 }}
                  animate={{
                    opacity: dimmed ? 0.25 : 1,
                    y: hovered ? n.y - 5 : n.y,
                    x: n.x,
                    scale: hovered ? 1.04 : 1,
                  }}
                  exit={{ opacity: 0, scale: 0.85, y: n.y - 12, x: n.x }}
                  transition={{
                    opacity:  { duration: 0.3,  delay: sibIdx * 0.08 },
                    y:        { type: "spring", stiffness: 90, damping: 18 },
                    x:        { type: "spring", stiffness: 90, damping: 18 },
                    scale:    { type: "spring", stiffness: 150, damping: 18 },
                  }}
                >
                  <SpouseCard node={n} dimmed={dimmed} />
                  <PersonCard
                    node={n}
                    expanded={expandedIds.has(n.id)}
                    hovered={hovered}
                    onToggle={() => toggle(n.id)}
                    onHover={() => setHoveredId(n.id)}
                    onLeave={() => setHoveredId(null)}
                    onOpen={() => setSelectedNode(n)}
                  />
                </motion.g>
              );
            })}
          </AnimatePresence>
        </g>
      </svg>

      {/* ── Top-left toolbar ── */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
        {/* Search */}
        <motion.button
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 120, damping: 16 }}
          onClick={() => setShowSearch(true)}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all hover:shadow-md active:scale-95"
          style={{
            background: "#ffffff",
            color: D.textSub,
            border: "1px solid #e8e2da",
            boxShadow: "0 1px 6px rgba(28,25,23,0.08)",
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <span>Search</span>
          <span className="text-[9px] px-1 py-0.5 rounded hidden sm:inline"
            style={{ background: "#f0ede8", color: D.textMuted }}>⌘F</span>
        </motion.button>

        {/* Fit to screen */}
        <motion.button
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, type: "spring", stiffness: 120, damping: 16 }}
          onClick={() => {
            if (!layout || !containerRef.current) return;
            const { bbox: b } = layout;
            const rect = containerRef.current.getBoundingClientRect();
            const pad = 80;
            const cw = b.x2 - b.x1 + pad * 2;
            const ch = b.y2 - b.y1 + pad * 2;
            const s = Math.min((rect.width - pad) / Math.max(cw, 1), (rect.height - pad) / Math.max(ch, 1), 1.4);
            setZoom({ scale: s, tx: rect.width / 2 - ((b.x1 + b.x2) / 2) * s, ty: rect.height / 2 - ((b.y1 + b.y2) / 2) * s });
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all hover:shadow-md active:scale-95"
          style={{
            background: "#ffffff",
            color: D.textSub,
            border: "1px solid #e8e2da",
            boxShadow: "0 1px 6px rgba(28,25,23,0.08)",
          }}
          title="Fit to screen"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
          </svg>
          <span className="hidden sm:inline">Fit</span>
        </motion.button>
      </div>

      {/* ── Bottom-left zoom controls ── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, type: "spring", stiffness: 120, damping: 16 }}
        className="absolute bottom-4 left-4 z-20 flex items-center gap-1.5"
      >
        {[
          { label: "+", action: () => setZoom(z => ({ ...z, scale: Math.min(3.5, z.scale * 1.25) })) },
          { label: "−", action: () => setZoom(z => ({ ...z, scale: Math.max(0.1, z.scale / 1.25) })) },
        ].map(({ label, action }) => (
          <button
            key={label}
            onClick={action}
            className="w-8 h-8 flex items-center justify-center rounded-xl text-base font-medium transition-all hover:shadow-md active:scale-90"
            style={{
              background: "#ffffff",
              color: D.textSub,
              border: "1px solid #e8e2da",
              boxShadow: "0 1px 4px rgba(28,25,23,0.08)",
            }}
          >
            {label}
          </button>
        ))}
        <div className="text-[10px] font-semibold px-2 py-1 rounded-lg tabular-nums"
          style={{
            background: "#ffffff",
            color: D.textMuted,
            border: "1px solid #e8e2da",
            boxShadow: "0 1px 4px rgba(28,25,23,0.06)",
          }}>
          {Math.round(scale * 100)}%
        </div>
      </motion.div>

      {/* ── Mobile pan hint ── */}
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        transition={{ delay: 2 }}
        className="absolute bottom-4 right-4 z-10 sm:hidden text-[10px] px-2.5 py-1.5 rounded-lg"
        style={{ background: "rgba(255,255,255,0.9)", color: D.textMuted, border: "1px solid #e8e2da" }}
      >
        Pinch to zoom · drag to pan
      </motion.div>

      {/* Shift+drag hint — desktop */}
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        transition={{ delay: 2.5 }}
        className="absolute bottom-4 right-4 z-10 hidden sm:block text-[10px] px-2.5 py-1.5 rounded-lg"
        style={{ background: "rgba(255,255,255,0.9)", color: D.textMuted, border: "1px solid #e8e2da" }}
      >
        Scroll to zoom · Shift+drag to pan · Double-click for details
      </motion.div>

      {/* Detail panel */}
      <AnimatePresence>
        {selectedNode && (
          <DetailPanel
            key={selectedNode.id}
            node={selectedNode}
            onClose={() => setSelectedNode(null)}
          />
        )}
      </AnimatePresence>

      {/* Search overlay */}
      <AnimatePresence>
        {showSearch && (
          <SearchOverlay
            root={layout.root}
            onSelect={n => {
              setSelectedNode(n);
              const rect = containerRef.current?.getBoundingClientRect();
              if (rect) {
                const s = Math.max(zoomRef.current.scale, 0.7);
                setZoom({
                  scale: s,
                  tx: rect.width / 2 - (n.x + CW / 2) * s,
                  ty: rect.height / 2 - (n.y + CH / 2) * s,
                });
              }
            }}
            onClose={() => setShowSearch(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
