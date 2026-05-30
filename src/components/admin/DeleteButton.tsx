"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deletePerson } from "@/app/actions/members";

export default function DeleteButton({ personId }: { personId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  if (confirming) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-sm" style={{ color: "hsl(20, 10%, 45%)" }}>Delete this member?</span>
        <button
          onClick={() => startTransition(() => deletePerson(personId))}
          disabled={pending}
          className="px-3 py-1.5 rounded-lg text-sm font-medium text-white"
          style={{ background: "hsl(0, 72%, 40%)" }}
        >
          {pending ? "Deleting…" : "Yes, delete"}
        </button>
        <button
          onClick={() => setConfirming(false)}
          className="px-3 py-1.5 rounded-lg text-sm border"
          style={{ borderColor: "hsl(40, 12%, 82%)" }}
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setConfirming(true)}
      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm border transition-colors hover:bg-red-50"
      style={{ borderColor: "hsl(40, 12%, 82%)", color: "hsl(0, 60%, 45%)" }}
    >
      <Trash2 className="w-4 h-4" />
      Delete
    </button>
  );
}
