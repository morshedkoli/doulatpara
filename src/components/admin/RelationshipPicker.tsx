"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import { toast } from "sonner";
import { Plus, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addParent, addChild, addPartnership, removeParent, removeChild, removePartnership } from "@/app/actions/members";
import type { Person, ParentChild, Partnership } from "@prisma/client";

interface PersonResult { id: string; firstName: string; lastName: string; birthDate: string | null; gender: string | null }

interface Props {
  personId: string;
  parents: (ParentChild & { parent: Person })[];
  childLinks: (ParentChild & { child: Person })[];
  partnerships: (Partnership & { partner: Person })[];
}

function PersonSearchInput({ onSelect }: { onSelect: (p: PersonResult) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PersonResult[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(async () => {
      if (!query.trim()) { setResults([]); return; }
      const res = await fetch(`/api/members/search?q=${encodeURIComponent(query)}`);
      setResults(await res.json());
      setOpen(true);
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by name…"
        className="text-sm"
      />
      {open && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 rounded-lg shadow-lg overflow-hidden" style={{ background: "white", border: "1px solid hsl(40, 12%, 82%)" }}>
          {results.map((p) => (
            <button
              key={p.id}
              type="button"
              className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-left hover:bg-[hsl(40,20%,96%)] transition-colors"
              onClick={() => {
                onSelect(p);
                setQuery("");
                setOpen(false);
              }}
            >
              <span className="font-medium">{p.firstName} {p.lastName}</span>
              {p.birthDate && <span className="text-xs" style={{ color: "hsl(20, 10%, 50%)" }}>b. {p.birthDate}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function RelSection({
  title,
  items,
  onAdd,
  onRemove,
  addLabel,
}: {
  title: string;
  items: { id: string; label: string; sublabel?: string }[];
  onAdd: (personId: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  addLabel: string;
}) {
  const [adding, setAdding] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <div className="rounded-lg p-4" style={{ border: "1px solid hsl(40, 12%, 86%)" }}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold" style={{ color: "hsl(20, 15%, 12%)" }}>{title}</h3>
        <Button size="sm" variant="outline" onClick={() => setAdding(true)} className="text-xs h-7">
          <Plus className="w-3 h-3 mr-1" />{addLabel}
        </Button>
      </div>

      {items.length === 0 && !adding && (
        <p className="text-xs" style={{ color: "hsl(20, 10%, 55%)" }}>None added yet.</p>
      )}

      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-2 text-sm py-1">
            <span className="font-medium" style={{ color: "hsl(20, 15%, 12%)" }}>{item.label}</span>
            {item.sublabel && <span className="text-xs" style={{ color: "hsl(20, 10%, 50%)" }}>{item.sublabel}</span>}
            <button
              type="button"
              onClick={() => startTransition(() => onRemove(item.id))}
              className="ml-auto p-1 rounded hover:bg-red-50"
            >
              <X className="w-3.5 h-3.5" style={{ color: "hsl(0, 60%, 50%)" }} />
            </button>
          </div>
        ))}
      </div>

      {adding && (
        <div className="mt-3">
          <PersonSearchInput
            onSelect={(p) => {
              setAdding(false);
              startTransition(() => onAdd(p.id));
            }}
          />
          <button type="button" className="text-xs mt-2" style={{ color: "hsl(20, 10%, 50%)" }} onClick={() => setAdding(false)}>Cancel</button>
        </div>
      )}
      {pending && <Loader2 className="w-4 h-4 animate-spin mt-2" style={{ color: "hsl(350, 60%, 28%)" }} />}
    </div>
  );
}

export default function RelationshipPicker({ personId, parents, childLinks, partnerships }: Props) {
  async function handleAddParent(parentId: string) {
    try {
      await addParent({ childId: personId, parentId, relType: "BIOLOGICAL" });
      toast.success("Parent added");
    } catch { toast.error("Could not add parent"); }
  }

  async function handleRemoveParent(id: string) {
    try {
      await removeParent(id, personId);
      toast.success("Parent removed");
    } catch { toast.error("Could not remove parent"); }
  }

  async function handleAddPartnership(partnerId: string) {
    try {
      await addPartnership({ partner1Id: personId, partner2Id: partnerId, type: "MARRIAGE", status: "CURRENT" });
      toast.success("Partner added");
    } catch { toast.error("Could not add partner"); }
  }

  async function handleRemovePartnership(id: string) {
    try {
      await removePartnership(id, personId);
      toast.success("Partner removed");
    } catch { toast.error("Could not remove partner"); }
  }

  async function handleAddChild(childId: string) {
    try {
      await addChild({ parentId: personId, childId, relType: "BIOLOGICAL" });
      toast.success("Child added");
    } catch { toast.error("Could not add child"); }
  }

  async function handleRemoveChild(id: string) {
    try {
      await removeChild(id, personId);
      toast.success("Child removed");
    } catch { toast.error("Could not remove child"); }
  }

  return (
    <div className="space-y-4">
      <RelSection
        title="Parents"
        addLabel="Add Parent"
        items={parents.map((p) => ({
          id: p.id,
          label: `${p.parent.firstName} ${p.parent.lastName}`,
          sublabel: p.relType.toLowerCase(),
        }))}
        onAdd={handleAddParent}
        onRemove={handleRemoveParent}
      />
      <RelSection
        title="Partners"
        addLabel="Add Partner"
        items={partnerships.map((p) => ({
          id: p.id,
          label: `${p.partner.firstName} ${p.partner.lastName}`,
          sublabel: `${p.type.toLowerCase()} · ${p.status.toLowerCase()}`,
        }))}
        onAdd={handleAddPartnership}
        onRemove={handleRemovePartnership}
      />
      <RelSection
        title="Children"
        addLabel="Add Child"
        items={childLinks.map((c) => ({
          id: c.id,
          label: `${c.child.firstName} ${c.child.lastName}`,
          sublabel: c.relType.toLowerCase(),
        }))}
        onAdd={handleAddChild}
        onRemove={handleRemoveChild}
      />
    </div>
  );
}
