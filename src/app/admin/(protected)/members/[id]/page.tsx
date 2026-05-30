import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { ArrowLeft, Trash2 } from "lucide-react";
import PersonForm from "@/components/admin/PersonForm";
import RelationshipPicker from "@/components/admin/RelationshipPicker";
import DeleteButton from "@/components/admin/DeleteButton";
import { formatLifespan } from "@/lib/utils";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function MemberDetailPage({ params }: Props) {
  const { id } = await params;

  const person = await db.person.findUnique({ where: { id } });
  if (!person) notFound();

  const [parentLinks, childLinks, partnerships1, partnerships2] = await Promise.all([
    db.parentChild.findMany({
      where: { childId: id },
      include: { parent: true },
    }),
    db.parentChild.findMany({
      where: { parentId: id },
      include: { child: true },
    }),
    db.partnership.findMany({
      where: { partner1Id: id },
      include: { partner2: true },
    }),
    db.partnership.findMany({
      where: { partner2Id: id },
      include: { partner1: true },
    }),
  ]);

  // Normalize partnerships to always show the "other" person
  const partnerships = [
    ...partnerships1.map((p) => ({ ...p, partner: p.partner2 })),
    ...partnerships2.map((p) => ({ ...p, partner: p.partner1 })),
  ];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/members"
            className="flex items-center gap-2 text-sm hover:opacity-70 transition-opacity"
            style={{ color: "hsl(20, 10%, 50%)" }}
          >
            <ArrowLeft className="w-4 h-4" />
            All Members
          </Link>
          <div>
            <h1 className="text-3xl font-bold" style={{ fontFamily: "Georgia, serif", color: "hsl(20, 15%, 12%)" }}>
              {person.firstName} {person.lastName}
            </h1>
            <p className="text-sm" style={{ color: "hsl(20, 10%, 45%)" }}>
              {formatLifespan(person.birthDate, person.deathDate)}
              {person.birthPlace && ` · ${person.birthPlace}`}
            </p>
          </div>
        </div>
        <DeleteButton personId={person.id} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile */}
        <div className="lg:col-span-2 rounded-xl p-6 shadow-sm" style={{ background: "white", border: "1px solid hsl(40, 12%, 85%)" }}>
          <h2 className="text-lg font-semibold mb-5" style={{ color: "hsl(20, 15%, 12%)" }}>Profile</h2>
          <PersonForm person={person} />
        </div>

        {/* Family */}
        <div className="rounded-xl p-6 shadow-sm" style={{ background: "white", border: "1px solid hsl(40, 12%, 85%)" }}>
          <h2 className="text-lg font-semibold mb-5" style={{ color: "hsl(20, 15%, 12%)" }}>Family</h2>
          <RelationshipPicker
            personId={id}
            parents={parentLinks}
            children={childLinks.map((c) => ({ ...c, child: c.child }))}
            partnerships={partnerships}
          />
        </div>
      </div>
    </div>
  );
}
