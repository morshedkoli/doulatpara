import Link from "next/link";
import { db } from "@/lib/db";
import { Users, UserPlus, TreeDeciduous, Heart } from "lucide-react";

export default async function AdminDashboard() {
  const [totalPeople, totalPartnerships, totalLinks] = await Promise.all([
    db.person.count(),
    db.partnership.count(),
    db.parentChild.count(),
  ]);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold" style={{ fontFamily: "Georgia, serif", color: "hsl(20, 15%, 12%)" }}>
          Dashboard
        </h1>
        <p className="mt-1 text-sm" style={{ color: "hsl(20, 10%, 45%)" }}>
          Manage the Doulatpara family tree
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        {[
          { label: "Family Members", value: totalPeople, icon: Users, color: "hsl(350, 60%, 28%)" },
          { label: "Partnerships", value: totalPartnerships, icon: Heart, color: "hsl(150, 30%, 22%)" },
          { label: "Parent Links", value: totalLinks, icon: TreeDeciduous, color: "hsl(38, 65%, 52%)" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-xl p-6 shadow-sm" style={{ background: "white", border: "1px solid hsl(40, 12%, 85%)" }}>
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium" style={{ color: "hsl(20, 10%, 45%)" }}>{label}</span>
              <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: color + "20" }}>
                <Icon className="w-4 h-4" style={{ color }} />
              </div>
            </div>
            <div className="text-3xl font-bold" style={{ color: "hsl(20, 15%, 12%)" }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="rounded-xl p-6 shadow-sm" style={{ background: "white", border: "1px solid hsl(40, 12%, 85%)" }}>
        <h2 className="text-lg font-semibold mb-4" style={{ color: "hsl(20, 15%, 12%)" }}>Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/members/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white transition-opacity hover:opacity-90"
            style={{ background: "hsl(350, 60%, 28%)" }}
          >
            <UserPlus className="w-4 h-4" />
            Add Family Member
          </Link>
          <Link
            href="/admin/members"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
            style={{ border: "1px solid hsl(40, 12%, 82%)", color: "hsl(20, 15%, 12%)" }}
          >
            <Users className="w-4 h-4" />
            View All Members
          </Link>
          <Link
            href="/tree"
            target="_blank"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
            style={{ border: "1px solid hsl(40, 12%, 82%)", color: "hsl(20, 15%, 12%)" }}
          >
            <TreeDeciduous className="w-4 h-4" />
            View Public Tree
          </Link>
        </div>
      </div>
    </div>
  );
}
