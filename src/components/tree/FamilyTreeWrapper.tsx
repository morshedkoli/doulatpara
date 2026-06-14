"use client";

import dynamic from "next/dynamic";
import { TreeDeciduous } from "lucide-react";
import type { TreeData } from "@/lib/tree-layout";

function TreeSkeleton() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-6">
      <div
        className="w-16 h-16 rounded-full animate-pulse flex items-center justify-center"
        style={{ background: "#f0ede8" }}
      >
        <TreeDeciduous className="w-8 h-8 opacity-40" style={{ color: "#78716c" }} />
      </div>
      <div
        className="text-sm animate-pulse"
        style={{ color: "#78716c", fontFamily: "system-ui,-apple-system,sans-serif" }}
      >
        Loading family tree…
      </div>
      <div className="flex gap-3">
        <div className="w-24 h-3 rounded-full animate-pulse" style={{ background: "#e8e2da" }} />
        <div className="w-16 h-3 rounded-full animate-pulse" style={{ background: "#e8e2da" }} />
      </div>
      <div className="flex flex-col items-center gap-2 mt-4">
        <div className="w-48 h-20 rounded-xl animate-pulse" style={{ background: "#ffffff", border: "1px solid #e8e2da" }} />
        <div className="flex gap-3 mt-4">
          <div className="w-48 h-20 rounded-xl animate-pulse" style={{ background: "#ffffff", border: "1px solid #e8e2da" }} />
          <div className="w-48 h-20 rounded-xl animate-pulse" style={{ background: "#ffffff", border: "1px solid #e8e2da" }} />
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
