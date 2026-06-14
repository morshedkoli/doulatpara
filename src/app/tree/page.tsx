import Link from "next/link";
import { db } from "@/lib/db";
import { TreeDeciduous, Home } from "lucide-react";
import type { TreeData } from "@/lib/tree-layout";
import FamilyTreeWrapper from "@/components/tree/FamilyTreeWrapper";

export const revalidate = 60;

export default async function TreePage() {
  const [people, parentLinks, partnerships] = await Promise.all([
    db.person.findMany({ where: { isPrivate: false }, orderBy: { createdAt: "asc" } }),
    db.parentChild.findMany({
      where: { parent: { isPrivate: false }, child: { isPrivate: false } },
    }),
    db.partnership.findMany({
      where: { partner1: { isPrivate: false }, partner2: { isPrivate: false } },
    }),
  ]);

  const data: TreeData = { people, parentLinks, partnerships };

  return (
    <div className="flex flex-col h-screen" style={{ background: "#f7f6f3" }}>
      {/* Light topbar */}
      <header
        className="flex items-center justify-between px-5 py-2.5 z-20 flex-shrink-0"
        style={{
          background: "rgba(255,255,255,0.92)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          borderBottom: "1px solid rgba(28,25,23,0.06)",
          boxShadow: "0 1px 4px rgba(28,25,23,0.02)",
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="flex items-center justify-center w-7 h-7 rounded-lg"
            style={{ background: "#1c1917" }}
          >
            <TreeDeciduous className="w-4 h-4 text-white" />
          </div>
          <span className="text-sm font-semibold" style={{ color: "#1c1917", fontFamily: "Georgia, serif" }}>
            Doulatpara
          </span>
          <span style={{ color: "#78716c", fontSize: 13, fontFamily: "Georgia, serif" }}>
            Family Tree
          </span>
          <div
            className="text-[10px] px-2 py-0.5 rounded-full font-medium ml-1"
            style={{ background: "#f5f5f4", color: "#57534e", border: "1px solid #e8e2da" }}
          >
            {people.length} {people.length === 1 ? "member" : "members"}
          </div>
        </div>
        <Link
          href="/"
          className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg transition-all hover:bg-stone-100 active:scale-95 font-medium"
          style={{ color: "#57534e" }}
        >
          <Home className="w-3.5 h-3.5" />
          Home
        </Link>
      </header>

      {/* Tree canvas */}
      <div className="flex-1 relative">
        {people.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: "#f0ede8" }}
            >
              <TreeDeciduous className="w-8 h-8" style={{ color: "#a8a29e", opacity: 0.5 }} />
            </div>
            <p className="text-lg" style={{ color: "#78716c", fontFamily: "Georgia, serif" }}>
              No family members yet.
            </p>
            <Link
              href="/admin/members/new"
              className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90 hover:scale-105 active:scale-95 shadow-md"
              style={{ background: "#1c1917" }}
            >
              Add the first member
            </Link>
          </div>
        ) : (
          <FamilyTreeWrapper data={data} />
        )}
      </div>

      {/* Legend */}
      <div
        className="flex-shrink-0 flex items-center gap-5 px-5 py-2 text-[11px] z-10"
        style={{
          background: "rgba(255,255,255,0.9)",
          backdropFilter: "blur(8px)",
          WebkitBackdropFilter: "blur(8px)",
          borderTop: "1px solid rgba(28,25,23,0.06)",
        }}
      >
        <div className="flex items-center gap-1.5">
          <svg width="22" height="6" viewBox="0 0 22 6">
            <line x1="0" y1="3" x2="22" y2="3" stroke="#a8a29e" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span style={{ color: "#57534e" }}>Parent–child</span>
        </div>
        <div className="flex items-center gap-1.5">
          <svg width="22" height="6" viewBox="0 0 22 6">
            <line x1="0" y1="3" x2="22" y2="3" stroke="#d6b4b4" strokeWidth="1.5" strokeDasharray="3 2" strokeLinecap="round" />
          </svg>
          <span style={{ color: "#57534e" }}>Partnership</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full" style={{ background: "#2563eb" }} />
          <span style={{ color: "#57534e" }}>Male</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full" style={{ background: "#c026d3" }} />
          <span style={{ color: "#57534e" }}>Female</span>
        </div>
        <span className="ml-auto" style={{ color: "#a8a29e" }}>
          Double-click to expand · connected lines show ancestry
        </span>
      </div>
    </div>
  );
}
