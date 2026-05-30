import dagre from "@dagrejs/dagre";
import type { Node, Edge } from "@xyflow/react";

export interface TreePerson {
  id: string;
  firstName: string;
  lastName: string;
  maidenName: string | null;
  gender: string | null;
  birthDate: string | null;
  deathDate: string | null;
  photoUrl: string | null;
  isLiving: boolean;
}

export interface TreeData {
  people: TreePerson[];
  parentLinks: { id: string; parentId: string; childId: string }[];
  partnerships: { id: string; partner1Id: string; partner2Id: string; type: string; status: string }[];
}

const NODE_W = 160;
const NODE_H = 90;
const COUPLE_W = 20;
const COUPLE_H = 20;

export function buildTreeLayout(data: TreeData): { nodes: Node[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "TB", nodesep: 40, ranksep: 80, edgesep: 20 });

  // Add person nodes
  for (const p of data.people) {
    g.setNode(`p_${p.id}`, { width: NODE_W, height: NODE_H });
  }

  // Add couple nodes (invisible junction for partners)
  const coupleMap = new Map<string, string>(); // "p1Id-p2Id" -> coupleNodeId
  for (const partnership of data.partnerships) {
    const key = [partnership.partner1Id, partnership.partner2Id].sort().join("-");
    if (!coupleMap.has(key)) {
      const coupleId = `couple_${key}`;
      coupleMap.set(key, coupleId);
      g.setNode(coupleId, { width: COUPLE_W, height: COUPLE_H });
      // horizontal edges from each partner to couple node
      g.setEdge(`p_${partnership.partner1Id}`, coupleId, { weight: 2 });
      g.setEdge(`p_${partnership.partner2Id}`, coupleId, { weight: 2 });
    }
  }

  // Parent-child edges: from parent or couple node to child
  for (const link of data.parentLinks) {
    // Find if both parents share a couple node
    const sibling = data.parentLinks.find(
      (l) => l.childId === link.childId && l.parentId !== link.parentId
    );
    let source = `p_${link.parentId}`;
    if (sibling) {
      const coupleKey = [link.parentId, sibling.parentId].sort().join("-");
      const coupleNode = coupleMap.get(coupleKey);
      if (coupleNode) source = coupleNode;
    }
    g.setEdge(source, `p_${link.childId}`, { weight: 1 });
  }

  dagre.layout(g);

  const nodes: Node[] = [];
  const edges: Edge[] = [];

  for (const p of data.people) {
    const nodeId = `p_${p.id}`;
    const pos = g.node(nodeId);
    nodes.push({
      id: nodeId,
      type: "personCard",
      position: { x: pos.x - NODE_W / 2, y: pos.y - NODE_H / 2 },
      data: { person: p },
      draggable: false,
    });
  }

  // Couple nodes (hidden)
  for (const [, coupleId] of coupleMap) {
    const pos = g.node(coupleId);
    nodes.push({
      id: coupleId,
      type: "coupleNode",
      position: { x: pos.x - COUPLE_W / 2, y: pos.y - COUPLE_H / 2 },
      data: {},
      draggable: false,
    });
  }

  // Edges
  for (const edge of g.edges()) {
    const isCouple = edge.v.startsWith("couple_") || edge.w.startsWith("couple_");
    const isPartnerToCouple =
      (edge.v.startsWith("p_") && edge.w.startsWith("couple_")) ||
      (edge.v.startsWith("couple_") && edge.w.startsWith("p_"));

    edges.push({
      id: `e_${edge.v}_${edge.w}`,
      source: edge.v,
      target: edge.w,
      type: isPartnerToCouple ? "partnerEdge" : "parentChildEdge",
      animated: false,
      style: isPartnerToCouple
        ? { stroke: "hsl(38, 65%, 52%)", strokeWidth: 2, strokeDasharray: "4 3" }
        : { stroke: "hsl(20, 15%, 40%)", strokeWidth: 1.5 },
    });
  }

  return { nodes, edges };
}
