"use client";

import dynamic from "next/dynamic";
import { TreeDeciduous } from "lucide-react";
import type { TreeData } from "@/lib/tree-layout";

function TreeSkeleton() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-6">
      <div
        className="w-16 h-16 rounded-full animate-shimmer flex items-center justify-center"
        style={{ borderRadius: "50%" }}
      >
        <TreeDeciduous className="w-8 h-8 opacity-30" style={{ color: "hsl(20, 15%, 30%)" }} />
      </div>
      <div
        className="text-sm animate-fade-in-up"
        style={{ color: "hsl(20, 10%, 55%)", fontFamily: "Georgia, serif" }}
      >
        Growing the family tree…
      </div>
      <div className="flex gap-3">
        <div className="w-24 h-3 rounded-full animate-shimmer" style={{ background: "hsl(40, 12%, 86%)" }} />
        <div className="w-16 h-3 rounded-full animate-shimmer" style={{ background: "hsl(40, 12%, 86%)" }} />
      </div>
      <div className="flex flex-col items-center gap-2 mt-4">
        <div className="w-40 h-16 rounded-xl animate-shimmer" style={{ background: "hsl(40, 12%, 88%)" }} />
        <div className="flex gap-2 mt-2">
          <div className="w-32 h-12 rounded-xl animate-shimmer" style={{ background: "hsl(40, 12%, 88%)" }} />
          <div className="w-32 h-12 rounded-xl animate-shimmer" style={{ background: "hsl(40, 12%, 88%)" }} />
        </div>
      </div>
    </div>
  );
}

const BotanicalTree = dynamic(() => import("./BotanicalTree"), {
  ssr: false,
  loading: () => <TreeSkeleton />,
});

export default function FamilyTreeWrapper({ data }: { data: TreeData }) {
  return <BotanicalTree data={data} />;
}
