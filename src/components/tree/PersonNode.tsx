"use client";

import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
  useMemo,
  useCallback,
  useEffect,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { HierarchyData } from "@/lib/tree-hierarchy";
import PersonNodeCard from "./PersonNodeCard";
import { useTreeZoom } from "./TreeZoomContext";

export interface PersonNodeHandle {
  getCardEl: () => HTMLDivElement | null;
}

interface Props {
  personId: string;
  hierarchy: HierarchyData;
  depth: number;
  defaultExpanded?: boolean;
}

interface SvgPath {
  d: string;
  key: string;
}

/* ── Variants ── */

const childContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07, delayChildren: 0.08 },
  },
  exit: {
    opacity: 0,
    transition: { staggerChildren: 0.03, staggerDirection: -1 },
  },
};

const childItemVariants = {
  hidden: { opacity: 0, x: -24, scale: 0.92, filter: "blur(2px)" },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: { type: "spring" as const, stiffness: 240, damping: 20 },
  },
  exit: {
    opacity: 0,
    x: -16,
    scale: 0.93,
    filter: "blur(1px)",
    transition: { duration: 0.15 },
  },
};

const connectionPathVariants = {
  hidden: { pathLength: 0, opacity: 0 },
  visible: (i: number) => ({
    pathLength: 1,
    opacity: 0.8,
    transition: {
      pathLength: {
        duration: 0.55,
        delay: 0.08 + i * 0.06,
        ease: [0.25, 0.1, 0.25, 1] as [number, number, number, number],
      },
      opacity: { duration: 0.2, delay: 0.08 + i * 0.06 },
    },
  }),
};

/* ── Collapsed connector — always visible when children exist ── */

function ConnectorStub() {
  return (
    <div className="flex items-center flex-shrink-0" style={{ width: 40, height: 2, position: "relative" }}>
      <div className="absolute inset-0 flex items-center">
        <div
          className="w-full"
          style={{
            height: 1.5,
            background: "linear-gradient(90deg, hsl(38 55% 50% / 0.45), hsl(38 55% 50% / 0.15))",
            borderRadius: 1,
          }}
        />
      </div>
      <div
        className="absolute right-0 w-2 h-2 rounded-full animate-pulse-dot"
        style={{
          background: "hsl(38, 55%, 50%)",
          boxShadow: "0 0 4px hsl(38 55% 50% / 0.4)",
        }}
      />
    </div>
  );
}

/* ── Component ── */

const PersonNode = forwardRef<PersonNodeHandle, Props>(
  ({ personId, hierarchy, depth, defaultExpanded = false }, ref) => {
    const [expanded, setExpanded] = useState(defaultExpanded);
    const [paths, setPaths] = useState<SvgPath[]>([]);
    const [svgSize, setSvgSize] = useState({ w: 0, h: 0 });

    const containerRef = useRef<HTMLDivElement>(null);
    const cardRef = useRef<HTMLDivElement>(null);
    const childHandles = useRef<(PersonNodeHandle | null)[]>([]);

    const expandedRef = useRef(expanded);
    useEffect(() => { expandedRef.current = expanded; }, [expanded]);

    const onNodeToggle = useTreeZoom();

    useImperativeHandle(ref, () => ({ getCardEl: () => cardRef.current }));

    const visibleChildren = useMemo(() => {
      const all = hierarchy.childrenMap.get(personId) ?? [];
      return all.filter(
        (id) =>
          hierarchy.primaryParentMap.get(id) === personId ||
          !hierarchy.primaryParentMap.has(id)
      );
    }, [hierarchy, personId]);

    const visibleChildrenRef = useRef(visibleChildren);
    useEffect(() => { visibleChildrenRef.current = visibleChildren; }, [visibleChildren]);

    const computePaths = useCallback(() => {
      if (!expandedRef.current || !containerRef.current || !cardRef.current) {
        setPaths([]);
        return;
      }

      const containerRect = containerRef.current.getBoundingClientRect();
      const cardRect = cardRef.current.getBoundingClientRect();
      if (!containerRect.width) return;

      const x1 = cardRect.right - containerRect.left;
      const y1 = cardRect.top + cardRect.height / 2 - containerRect.top;

      const newPaths: SvgPath[] = [];

      childHandles.current.forEach((handle, i) => {
        const childCard = handle?.getCardEl();
        if (!childCard) return;

        const childRect = childCard.getBoundingClientRect();
        if (!childRect.width) return;

        const x2 = childRect.left - containerRect.left;
        const y2 = childRect.top + childRect.height / 2 - containerRect.top;

        if (x2 <= x1) return;

        const ctrl = (x2 - x1) * 0.45;
        const d = `M ${x1} ${y1} C ${x1 + ctrl} ${y1}, ${x2 - ctrl} ${y2}, ${x2} ${y2}`;
        newPaths.push({ d, key: `${personId}-${visibleChildrenRef.current[i] ?? i}` });
      });

      setSvgSize({ w: containerRect.width, h: containerRect.height });
      setPaths(newPaths);
    }, [personId]);

    useEffect(() => {
      if (!expanded) {
        const t = setTimeout(() => setPaths([]), 0);
        return () => clearTimeout(t);
      }
      const t = setTimeout(computePaths, 80);
      return () => clearTimeout(t);
    }, [expanded, computePaths]);

    useEffect(() => {
      if (!expanded || !containerRef.current) return;
      const obs = new ResizeObserver(computePaths);
      obs.observe(containerRef.current);
      return () => obs.disconnect();
    }, [expanded, computePaths]);

    const person = hierarchy.personMap.get(personId);
    if (!person) return null;

    const hasChildren = visibleChildren.length > 0;

    return (
      <div ref={containerRef} className="relative flex flex-row items-start" style={{ paddingTop: 8 }}>
        {/* Card */}
        <motion.div
          style={{ position: "relative", zIndex: 2, flexShrink: 0 }}
          animate={
            expanded
              ? {
                  boxShadow: [
                    "0 0 0 0 hsl(38 65% 52% / 0.2)",
                    "0 0 0 8px hsl(38 65% 52% / 0)",
                  ],
                }
              : {}
          }
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <PersonNodeCard
            ref={cardRef}
            person={person}
            isExpanded={expanded}
            childCount={visibleChildren.length}
            onClick={() => {
              if (expanded) setPaths([]);
              setExpanded((v) => !v);
              if (cardRef.current) onNodeToggle?.(cardRef.current);
            }}
          />
        </motion.div>

        {/* Connector area — always present when children exist */}
        {hasChildren && (
          <>
            {!expanded && (
              <div className="flex items-center flex-shrink-0" style={{ minHeight: 158, paddingLeft: 12 }}>
                <ConnectorStub />
              </div>
            )}

            {/* Expanded: full SVG bezier curves + children */}
            <AnimatePresence>
              {expanded && (
                <motion.div
                  className="relative flex flex-row items-center"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {/* SVG connection lines */}
                  {paths.length > 0 && (
                    <svg
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: svgSize.w,
                        height: svgSize.h,
                        pointerEvents: "none",
                        zIndex: 1,
                        overflow: "visible",
                      }}
                    >
                      <defs>
                        {paths.map((p, i) => (
                          <linearGradient
                            key={`grad-${p.key}`}
                            id={`line-grad-${i}`}
                            x1="0" y1="0" x2="1" y2="0"
                          >
                            <stop offset="0%" stopColor="hsl(38, 55%, 60%)" stopOpacity={0.3} />
                            <stop offset="50%" stopColor="hsl(38, 62%, 46%)" stopOpacity={0.85} />
                            <stop offset="100%" stopColor="hsl(38, 55%, 60%)" stopOpacity={0.3} />
                          </linearGradient>
                        ))}
                      </defs>
                      {paths.map((p, i) => (
                        <motion.path
                          key={p.key}
                          d={p.d}
                          fill="none"
                          stroke={`url(#line-grad-${i})`}
                          strokeWidth={1.8}
                          strokeLinecap="round"
                          custom={i}
                          variants={connectionPathVariants}
                          initial="hidden"
                          animate="visible"
                        />
                      ))}
                    </svg>
                  )}

                  {/* Children column */}
                  <motion.div
                    variants={childContainerVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    style={{ paddingLeft: 56, position: "relative", zIndex: 0 }}
                    className="flex flex-col gap-6"
                  >
                    {visibleChildren.map((childId, i) => (
                      <motion.div key={childId} variants={childItemVariants}>
                        <PersonNode
                          ref={(el) => {
                            childHandles.current[i] = el;
                          }}
                          personId={childId}
                          hierarchy={hierarchy}
                          depth={depth + 1}
                        />
                      </motion.div>
                    ))}
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>
    );
  }
);

PersonNode.displayName = "PersonNode";
export default PersonNode;
