import type { TreeData, TreePerson } from "@/lib/tree-layout";

export interface HierarchyData {
  personMap: Map<string, TreePerson>;
  childrenMap: Map<string, string[]>;
  parentsMap: Map<string, string[]>;
  partnerMap: Map<string, string[]>;
  /** Each child maps to the parent that "owns" it in the tree (BFS from roots). */
  primaryParentMap: Map<string, string>;
  rootIds: string[];
}

export function buildHierarchy(data: TreeData): HierarchyData {
  const personMap = new Map(data.people.map((p) => [p.id, p]));
  const childrenMap = new Map<string, string[]>();
  const parentsMap = new Map<string, string[]>();
  const partnerMap = new Map<string, string[]>();

  for (const link of data.parentLinks) {
    const siblings = childrenMap.get(link.parentId) ?? [];
    siblings.push(link.childId);
    childrenMap.set(link.parentId, siblings);

    const parents = parentsMap.get(link.childId) ?? [];
    parents.push(link.parentId);
    parentsMap.set(link.childId, parents);
  }

  for (const p of data.partnerships) {
    const p1 = partnerMap.get(p.partner1Id) ?? [];
    p1.push(p.partner2Id);
    partnerMap.set(p.partner1Id, p1);

    const p2 = partnerMap.get(p.partner2Id) ?? [];
    p2.push(p.partner1Id);
    partnerMap.set(p.partner2Id, p2);
  }

  const hasParent = new Set(data.parentLinks.map((l) => l.childId));
  const rootIds = data.people.filter((p) => !hasParent.has(p.id)).map((p) => p.id);

  if (rootIds.length === 0 && data.people.length > 0) {
    rootIds.push(data.people[0].id);
  }

  // BFS from roots to assign each child to its first-encountered parent.
  const primaryParentMap = new Map<string, string>();
  const visited = new Set<string>(rootIds);
  const queue = [...rootIds];

  while (queue.length > 0) {
    const id = queue.shift()!;
    for (const childId of childrenMap.get(id) ?? []) {
      if (!primaryParentMap.has(childId)) {
        primaryParentMap.set(childId, id);
      }
      if (!visited.has(childId)) {
        visited.add(childId);
        queue.push(childId);
      }
    }
  }

  return { personMap, childrenMap, parentsMap, partnerMap, primaryParentMap, rootIds };
}

export function getPrimaryRootId(hierarchy: HierarchyData): string | null {
  if (hierarchy.rootIds.length === 0) return null;
  if (hierarchy.rootIds.length === 1) return hierarchy.rootIds[0];

  let bestId = hierarchy.rootIds[0];
  let bestCount = 0;
  for (const id of hierarchy.rootIds) {
    const count = countDescendants(id, hierarchy.childrenMap);
    if (count > bestCount) {
      bestCount = count;
      bestId = id;
    }
  }
  return bestId;
}

function countDescendants(
  id: string,
  childrenMap: Map<string, string[]>,
  visited = new Set<string>()
): number {
  if (visited.has(id)) return 0;
  visited.add(id);
  return (childrenMap.get(id) ?? []).reduce(
    (s, c) => s + 1 + countDescendants(c, childrenMap, visited),
    0
  );
}
