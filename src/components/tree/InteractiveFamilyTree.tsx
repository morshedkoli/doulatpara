"use client";

import { useMemo, useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { TreeData } from "@/lib/tree-layout";
import { buildHierarchy, getPrimaryRootId } from "@/lib/tree-hierarchy";
import PersonNode from "./PersonNode";
import { TreeZoomContext } from "./TreeZoomContext";

/* ── Layered animated background ── */
function AmbientBackground() {
  return (
    <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 0 }}>
      {/* Base warm tone */}
      <div className="absolute inset-0" style={{ background: "hsl(40, 22%, 93%)" }} />

      {/* Large organic blobs that drift slowly */}
      <div
        className="absolute animate-ambient-drift"
        style={{
          top: "5%", left: "10%", width: "55%", height: "50%",
          background: "radial-gradient(ellipse at center, hsl(38, 50%, 75% / 0.07) 0%, transparent 70%)",
          borderRadius: "50%",
        }}
      />
      <div
        className="absolute animate-ambient-drift-2"
        style={{
          bottom: "10%", right: "8%", width: "50%", height: "45%",
          background: "radial-gradient(ellipse at center, hsl(350, 40%, 75% / 0.05) 0%, transparent 70%)",
          borderRadius: "50%",
        }}
      />
      <div
        className="absolute animate-ambient-spin"
        style={{
          top: "30%", left: "30%", width: "60%", height: "60%",
          background: "radial-gradient(ellipse at 40% 60%, hsl(150, 25%, 60% / 0.04) 0%, transparent 60%)",
          borderRadius: "50%",
        }}
      />

      {/* Warm glow wash */}
      <div
        className="absolute"
        style={{
          inset: 0,
          background: `
            radial-gradient(ellipse 70% 50% at 20% 20%, hsl(38 60% 70% / 0.06) 0%, transparent 70%),
            radial-gradient(ellipse 50% 60% at 80% 80%, hsl(350 50% 60% / 0.04) 0%, transparent 60%),
            radial-gradient(ellipse 40% 40% at 50% 50%, hsl(40 30% 80% / 0.06) 0%, transparent 60%)
          `,
        }}
      />

      {/* Dot grid overlay */}
      <svg aria-hidden="true" className="absolute inset-0 w-full h-full" style={{ opacity: 0.3 }}>
        <defs>
          <pattern id="dots-v2" x="0" y="0" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="hsl(38, 25%, 60%)" />
          </pattern>
          <pattern id="dots-v2-lg" x="0" y="0" width="56" height="56" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1.2" fill="hsl(38, 20%, 65% / 0.45)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dots-v2)" />
        <rect width="100%" height="100%" fill="url(#dots-v2-lg)" />
      </svg>

      {/* Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background: "radial-gradient(ellipse at center, transparent 50%, hsl(40 20% 85% / 0.25) 100%)",
        }}
      />
    </div>
  );
}

interface ZoomState {
  scale: number;
  tx: number;
  ty: number;
}

export default function InteractiveFamilyTree({ data }: { data: TreeData }) {
  const hierarchy = useMemo(() => buildHierarchy(data), [data]);
  const primaryRootId = useMemo(() => getPrimaryRootId(hierarchy), [hierarchy]);
  const [selectedRootId, setSelectedRootId] = useState<string | null>(primaryRootId);

  const outerRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<ZoomState>({ scale: 1, tx: 40, ty: 0 });
  const zoomRef = useRef(zoom);
  useEffect(() => { zoomRef.current = zoom; }, [zoom]);

  useEffect(() => {
    const t = setTimeout(() => {
      const outer = outerRef.current;
      const tree = treeRef.current;
      if (!outer || !tree) return;
      const outerH = outer.clientHeight;
      const treeH = tree.offsetHeight;
      setZoom({ scale: 1, tx: 40, ty: Math.max(40, (outerH - treeH) / 2) });
    }, 50);
    return () => clearTimeout(t);
  }, [selectedRootId]);

  const onNodeToggle = useCallback((cardEl: HTMLDivElement) => {
    setTimeout(() => {
      const outer = outerRef.current;
      const tree = treeRef.current;
      if (!outer || !tree || !cardEl.isConnected) return;

      const outerW = outer.clientWidth;
      const outerH = outer.clientHeight;
      const treeNaturalW = tree.offsetWidth;
      const treeNaturalH = tree.offsetHeight;

      const pad = 80;
      const newScale = Math.max(
        0.25,
        Math.min(
          (outerW - pad) / treeNaturalW,
          (outerH - pad) / treeNaturalH,
          1
        )
      );

      const { scale: curScale, tx: curTx, ty: curTy } = zoomRef.current;
      const outerRect = outer.getBoundingClientRect();
      const cardRect = cardEl.getBoundingClientRect();

      const cardCX = (cardRect.left + cardRect.width / 2 - outerRect.left - curTx) / curScale;
      const cardCY = (cardRect.top + cardRect.height / 2 - outerRect.top - curTy) / curScale;

      setZoom({
        scale: newScale,
        tx: outerW / 2 - cardCX * newScale,
        ty: outerH / 2 - cardCY * newScale,
      });
    }, 150);
  }, []);

  if (!selectedRootId) {
    return (
      <div className="flex items-center justify-center h-full">
        <p style={{ color: "hsl(20, 10%, 55%)" }}>No family data available.</p>
      </div>
    );
  }

  const multipleRoots = hierarchy.rootIds.length > 1;

  return (
    <div
      ref={outerRef}
      className="relative w-full h-full overflow-hidden"
    >
      <AmbientBackground />

      {multipleRoots && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 120, damping: 16 }}
          className="absolute flex items-center gap-2 flex-wrap"
          style={{ top: 20, left: 32, zIndex: 10 }}
        >
          <span
            className="text-xs mr-1"
            style={{ color: "hsl(20, 10%, 52%)", fontFamily: "Georgia, serif" }}
          >
            Family line:
          </span>
          {hierarchy.rootIds.map((rootId, idx) => {
            const p = hierarchy.personMap.get(rootId);
            if (!p) return null;
            const active = selectedRootId === rootId;
            return (
              <motion.button
                key={rootId}
                onClick={() => setSelectedRootId(rootId)}
                className="px-3 py-1 rounded-full text-xs font-medium cursor-pointer select-none"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + idx * 0.05 }}
                style={{
                  background: active ? "hsl(350, 60%, 28%)" : "hsl(0, 0%, 100%)",
                  color: active ? "hsl(0, 0%, 100%)" : "hsl(20, 15%, 35%)",
                  border: `1.5px solid ${active ? "hsl(350, 60%, 28%)" : "hsl(40, 12%, 80%)"}`,
                  boxShadow: active
                    ? "0 2px 8px hsl(350 60% 28% / 0.22)"
                    : "0 1px 3px hsl(20 15% 12% / 0.06)",
                  transition: "background 0.2s, color 0.2s, border-color 0.2s, box-shadow 0.2s",
                }}
                whileHover={{ scale: 1.06, transition: { type: "spring", stiffness: 300, damping: 12 } }}
                whileTap={{ scale: 0.96 }}
              >
                {p.firstName} {p.lastName}
              </motion.button>
            );
          })}
        </motion.div>
      )}

      {/* Pan/zoom layer */}
      <div
        ref={treeRef}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "max-content",
          transformOrigin: "0 0",
          transform: `translate(${zoom.tx}px, ${zoom.ty}px) scale(${zoom.scale})`,
          transition: "transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1)",
          willChange: "transform",
          zIndex: 1,
        }}
      >
        <TreeZoomContext.Provider value={onNodeToggle}>
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedRootId}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{
                opacity: { duration: 0.2 },
                scale: { type: "spring", stiffness: 150, damping: 16 },
              }}
            >
              <PersonNode
                personId={selectedRootId}
                hierarchy={hierarchy}
                depth={0}
                defaultExpanded={false}
              />
            </motion.div>
          </AnimatePresence>
        </TreeZoomContext.Provider>
      </div>
    </div>
  );
}
