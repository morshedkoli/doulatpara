"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createPerson, updatePerson } from "@/app/actions/members";
import type { Person } from "@prisma/client";

interface Props {
  person?: Person;
}

export default function PersonForm({ person }: Props) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        if (person) {
          await updatePerson(person.id, fd);
          toast.success("Member updated");
        } else {
          await createPerson(fd);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Something went wrong";
        if (!msg.includes("NEXT_REDIRECT")) toast.error(msg);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="firstName">First Name *</Label>
          <Input id="firstName" name="firstName" defaultValue={person?.firstName} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastName">Last Name *</Label>
          <Input id="lastName" name="lastName" defaultValue={person?.lastName} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="maidenName">Maiden Name</Label>
          <Input id="maidenName" name="maidenName" defaultValue={person?.maidenName ?? ""} placeholder="If applicable" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="gender">Gender</Label>
          <select
            id="gender"
            name="gender"
            defaultValue={person?.gender ?? ""}
            className="w-full h-10 px-3 rounded-md text-sm border outline-none"
            style={{ borderColor: "hsl(var(--border))", background: "white" }}
          >
            <option value="">Select…</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="birthDate">Birth Year / Date</Label>
          <Input id="birthDate" name="birthDate" defaultValue={person?.birthDate ?? ""} placeholder="e.g. 1955 or 1955-06-15" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="deathDate">Death Year / Date</Label>
          <Input id="deathDate" name="deathDate" defaultValue={person?.deathDate ?? ""} placeholder="Leave blank if living" />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="birthPlace">Birth Place</Label>
          <Input id="birthPlace" name="birthPlace" defaultValue={person?.birthPlace ?? ""} placeholder="e.g. Dhaka, Bangladesh" />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="photoUrl">Photo URL</Label>
          <Input id="photoUrl" name="photoUrl" defaultValue={person?.photoUrl ?? ""} placeholder="https://…" />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="biography">Biography</Label>
          <Textarea id="biography" name="biography" defaultValue={person?.biography ?? ""} rows={4} placeholder="A brief life story…" />
        </div>
      </div>

      {/* Toggles */}
      <div className="flex gap-6">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            name="isLiving"
            value="true"
            defaultChecked={person ? person.isLiving : true}
            className="rounded"
          />
          <span className="text-sm font-medium">Living</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            name="isPrivate"
            value="true"
            defaultChecked={person?.isPrivate ?? false}
            className="rounded"
          />
          <span className="text-sm font-medium">Private (hide from public)</span>
        </label>
      </div>

      <div className="flex gap-3">
        <Button
          type="submit"
          disabled={pending}
          style={{ background: "hsl(350, 60%, 28%)" }}
        >
          {pending ? "Saving…" : person ? "Save Changes" : "Create Member"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
