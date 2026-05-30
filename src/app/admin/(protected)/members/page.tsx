import Link from "next/link";
import { db } from "@/lib/db";
import { UserPlus, Search } from "lucide-react";
import { formatLifespan } from "@/lib/utils";

interface Props {
  searchParams: Promise<{ q?: string }>;
}

export default async function MembersPage({ searchParams }: Props) {
  const { q } = await searchParams;

  const people = await db.person.findMany({
    where: q
      ? {
          OR: [
            { firstName: { contains: q } },
            { lastName: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { firstName: "asc" },
  });

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: "Georgia, serif", color: "hsl(20, 15%, 12%)" }}>
            Family Members
          </h1>
          <p className="mt-1 text-sm" style={{ color: "hsl(20, 10%, 45%)" }}>
            {people.length} {people.length === 1 ? "person" : "people"}
          </p>
        </div>
        <Link
          href="/admin/members/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white"
          style={{ background: "hsl(350, 60%, 28%)" }}
        >
          <UserPlus className="w-4 h-4" />
          Add Member
        </Link>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "hsl(20, 10%, 50%)" }} />
        <form>
          <input
            name="q"
            defaultValue={q}
            placeholder="Search by name…"
            className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm outline-none"
            style={{
              background: "white",
              border: "1px solid hsl(40, 12%, 82%)",
              color: "hsl(20, 15%, 12%)",
            }}
          />
        </form>
      </div>

      {/* Table */}
      <div className="rounded-xl shadow-sm overflow-hidden" style={{ background: "white", border: "1px solid hsl(40, 12%, 85%)" }}>
        {people.length === 0 ? (
          <div className="p-12 text-center" style={{ color: "hsl(20, 10%, 50%)" }}>
            <p>No members found.</p>
            <Link href="/admin/members/new" className="text-sm mt-2 inline-block underline">
              Add the first family member
            </Link>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid hsl(40, 12%, 88%)", background: "hsl(40, 20%, 97%)" }}>
                <th className="text-left px-5 py-3 font-medium" style={{ color: "hsl(20, 10%, 45%)" }}>Name</th>
                <th className="text-left px-5 py-3 font-medium" style={{ color: "hsl(20, 10%, 45%)" }}>Born</th>
                <th className="text-left px-5 py-3 font-medium" style={{ color: "hsl(20, 10%, 45%)" }}>Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {people.map((person) => (
                <tr key={person.id} style={{ borderBottom: "1px solid hsl(40, 12%, 92%)" }} className="hover:bg-[hsl(40,20%,98%)] transition-colors">
                  <td className="px-5 py-3.5 font-medium" style={{ color: "hsl(20, 15%, 12%)" }}>
                    <div className="flex items-center gap-3">
                      {/* Avatar */}
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                        style={{
                          background: person.gender === "FEMALE" ? "hsl(350, 60%, 90%)" : "hsl(210, 60%, 88%)",
                          color: person.gender === "FEMALE" ? "hsl(350, 60%, 28%)" : "hsl(210, 60%, 28%)",
                        }}
                      >
                        {person.firstName[0]}{person.lastName[0]}
                      </div>
                      <span>{person.firstName} {person.lastName}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5" style={{ color: "hsl(20, 10%, 45%)" }}>
                    {formatLifespan(person.birthDate, person.deathDate) || "—"}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                      style={
                        person.isLiving
                          ? { background: "hsl(150, 50%, 90%)", color: "hsl(150, 50%, 25%)" }
                          : { background: "hsl(20, 10%, 88%)", color: "hsl(20, 10%, 40%)" }
                      }
                    >
                      {person.isLiving ? "Living" : "Deceased"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/admin/members/${person.id}`}
                      className="text-xs font-medium underline"
                      style={{ color: "hsl(350, 60%, 28%)" }}
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
