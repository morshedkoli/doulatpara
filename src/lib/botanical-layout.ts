import type { BotanPerson } from "./botanical-converter";

/* ── Types ── */

export interface Position {
  x: number;
  y: number;
}

export interface LayoutNode extends BotanPerson {
  weight: number;
  position: Position;
  spousePos?: Position;
  branchAngle: number;
  depth: number;
  offspring: number;
  children: LayoutNode[];
}

export interface LayoutConfig {
  baseLen: number;
  lenDecay: number;
  sectorSize: number;
  sectorDecay: number;
  jitterAmt: number;
}

export interface LayoutResult {
  root: LayoutNode;
  bbox: { xMin: number; xMax: number; yMin: number; yMax: number };
  config: LayoutConfig;
}

/* ── Helpers ── */

function jitter(id: string, amount: number): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = ((hash << 5) - hash) + id.charCodeAt(i);
    hash |= 0;
  }
  return ((Math.abs(hash) % 1000) / 1000 - 0.5) * 2 * amount;
}

/* ── Weight (leaf count in subtree) ── */

function computeWeights(node: BotanPerson & { weight?: number }): number {
  let w = 1;
  if (node.children) {
    for (const c of node.children) {
      w += computeWeights(c as BotanPerson & { weight?: number });
    }
  }
  (node as { weight: number }).weight = w;
  return w;
}

/* ── Count offspring (direct children + their children) ── */

function countOffspring(node: LayoutNode, visited?: Set<string>): number {
  if (!visited) visited = new Set();
  if (visited.has(node.id)) return 0;
  visited.add(node.id);
  let count = 0;
  for (const c of node.children) {
    count += 1 + countOffspring(c, visited);
  }
  return count;
}

/* ── Recursive positioning ── */

function computePositions(
  node: LayoutNode,
  baseAngle: number,
  sectorSize: number,
  depth: number,
  config: LayoutConfig,
) {
  const { baseLen, lenDecay, sectorDecay, jitterAmt } = config;
  const children = node.children;
  if (children.length === 0) return;

  const totalW = children.reduce((s, c) => s + c.weight, 0);
  let angleCursor = baseAngle - sectorSize / 2;

  for (const child of children) {
    const childSector = sectorSize * (child.weight / totalW);
    const rawAngle = angleCursor + childSector / 2;
    const angle = rawAngle + jitter(child.id + "a", jitterAmt);

    const len = baseLen / (1 + depth * lenDecay);
    const lenJit = 1 + jitter(child.id + "l", 0.12);

    child.position = {
      x: node.position.x + len * lenJit * Math.cos(angle),
      y: node.position.y + len * lenJit * Math.sin(angle),
    };
    child.branchAngle = angle;
    child.depth = depth;

    computePositions(child, angle, childSector * sectorDecay, depth + 1, config);
    angleCursor += childSector;
  }
}

/* ── Bounding box ── */

function computeBounds(node: LayoutNode, bbox: { xMin: number; xMax: number; yMin: number; yMax: number }) {
  const pos = node.position;
  if (pos.x < bbox.xMin) bbox.xMin = pos.x;
  if (pos.x > bbox.xMax) bbox.xMax = pos.x;
  if (pos.y < bbox.yMin) bbox.yMin = pos.y;
  if (pos.y > bbox.yMax) bbox.yMax = pos.y;

  if (node.spousePos) {
    if (node.spousePos.x < bbox.xMin) bbox.xMin = node.spousePos.x;
    if (node.spousePos.x > bbox.xMax) bbox.xMax = node.spousePos.x;
    if (node.spousePos.y < bbox.yMin) bbox.yMin = node.spousePos.y;
    if (node.spousePos.y > bbox.yMax) bbox.yMax = node.spousePos.y;
  }

  for (const c of node.children) computeBounds(c, bbox);
}

/* ── Main entry ── */

export function layout(root: BotanPerson, opts?: Partial<LayoutConfig>): LayoutResult {
  const config: LayoutConfig = {
    baseLen: opts?.baseLen ?? 130,
    lenDecay: opts?.lenDecay ?? 0.35,
    sectorSize: opts?.sectorSize ?? Math.PI * 0.55,
    sectorDecay: opts?.sectorDecay ?? 0.6,
    jitterAmt: opts?.jitterAmt ?? 0.07,
  };

  // Cast to LayoutNode with defaults
  const node = root as LayoutNode;
  computeWeights(node);

  // Position root at origin
  node.position = { x: 0, y: 0 };
  node.branchAngle = -Math.PI / 2;
  node.depth = 0;

  // Spouse position (side by side)
  if (node.spouse) {
    node.spousePos = { x: 52, y: 0 };
  }

  // Ensure all children are typed
  function ensureLayoutNode(n: BotanPerson): LayoutNode {
    const ln = n as LayoutNode;
    if (!ln.children) ln.children = [];
    for (let i = 0; i < ln.children.length; i++) {
      ln.children[i] = ensureLayoutNode(ln.children[i]);
    }
    return ln;
  }
  ensureLayoutNode(node);

  // Recursive positioning (depth 1 = first level of children)
  computePositions(node, -Math.PI / 2, config.sectorSize, 1, config);

  // Offspring counts for thickness
  function computeOffspring(n: LayoutNode) {
    n.offspring = countOffspring(n);
    for (const c of n.children) computeOffspring(c);
  }
  computeOffspring(node);

  // Bounding box
  const bbox = { xMin: Infinity, xMax: -Infinity, yMin: Infinity, yMax: -Infinity };
  computeBounds(node, bbox);
  const pad = 80;
  bbox.xMin -= pad;
  bbox.xMax += pad;
  bbox.yMin -= pad;
  bbox.yMax += pad;

  return { root: node, bbox, config };
}
