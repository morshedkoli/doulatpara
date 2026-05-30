import type { TreeData, TreePerson } from "./tree-layout";

export interface BotanPerson {
  id: string;
  name: string;
  nameEn: string;
  born: string;
  died: string;
  photo: string;
  gender: string;
  isLiving: boolean;
  spouse: { name: string; nameEn: string; born: string; died: string; photo: string } | null;
  children: BotanPerson[];
}

export function convertToBotanical(data: TreeData): BotanPerson | null {
  if (data.people.length === 0) return null;

  // Build children map: parentId → childIds
  const childrenMap = new Map<string, string[]>();
  for (const link of data.parentLinks) {
    const siblings = childrenMap.get(link.parentId) ?? [];
    siblings.push(link.childId);
    childrenMap.set(link.parentId, siblings);
  }

  // Build parents map: childId → parentIds
  const parentsMap = new Map<string, string[]>();
  for (const link of data.parentLinks) {
    const parents = parentsMap.get(link.childId) ?? [];
    parents.push(link.parentId);
    parentsMap.set(link.childId, parents);
  }

  // Build partner map: personId → partner person
  const partnerMap = new Map<string, TreePerson>();
  for (const p of data.partnerships) {
    const p1 = data.people.find((x) => x.id === p.partner1Id);
    const p2 = data.people.find((x) => x.id === p.partner2Id);
    if (p1 && p2) {
      partnerMap.set(p.partner1Id, p2);
      partnerMap.set(p.partner2Id, p1);
    }
  }

  // Find roots: people with no parents
  const hasParent = new Set(data.parentLinks.map((l) => l.childId));
  const rootPeople = data.people.filter((p) => !hasParent.has(p.id));
  if (rootPeople.length === 0) return null;

  // Use the first root
  const rootPerson = rootPeople[0];

  function buildPerson(p: TreePerson): BotanPerson {
    const spousePerson = partnerMap.get(p.id);
    return {
      id: p.id,
      name: `${p.firstName} ${p.lastName}`,
      nameEn: `${p.firstName} ${p.lastName}`,
      born: p.birthDate ?? "",
      died: p.deathDate ?? "",
      photo: p.photoUrl ?? "",
      gender: p.gender ?? "unknown",
      isLiving: p.isLiving,
      spouse: spousePerson
        ? {
            name: `${spousePerson.firstName} ${spousePerson.lastName}`,
            nameEn: `${spousePerson.firstName} ${spousePerson.lastName}`,
            born: spousePerson.birthDate ?? "",
            died: spousePerson.deathDate ?? "",
            photo: spousePerson.photoUrl ?? "",
          }
        : null,
      children: [],
    };
  }

  function buildTree(p: TreePerson): BotanPerson {
    const node = buildPerson(p);
    const childIds = childrenMap.get(p.id) ?? [];
    for (const childId of childIds) {
      const childPerson = data.people.find((x) => x.id === childId);
      if (childPerson) {
        node.children.push(buildTree(childPerson));
      }
    }
    return node;
  }

  return buildTree(rootPerson);
}
