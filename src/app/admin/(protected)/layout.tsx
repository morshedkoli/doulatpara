import Link from "next/link";
import { auth, signOut } from "@/lib/auth";
import { TreeDeciduous, Users, LogOut, LayoutDashboard } from "lucide-react";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <div className="min-h-screen flex" style={{ background: "hsl(40, 20%, 96%)" }}>
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 flex flex-col shadow-sm" style={{ background: "hsl(20, 15%, 12%)" }}>
        <div className="p-6 border-b" style={{ borderColor: "hsl(20, 15%, 20%)" }}>
          <Link href="/" className="flex items-center gap-2">
            <TreeDeciduous className="w-6 h-6" style={{ color: "hsl(38, 65%, 52%)" }} />
            <span className="font-bold text-white" style={{ fontFamily: "Georgia, serif" }}>Doulatpara</span>
          </Link>
          <p className="text-xs mt-1" style={{ color: "hsl(20, 10%, 55%)" }}>Admin Panel</p>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <Link
            href="/admin"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors hover:bg-white/10"
            style={{ color: "hsl(40, 12%, 80%)" }}
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </Link>
          <Link
            href="/admin/members"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors hover:bg-white/10"
            style={{ color: "hsl(40, 12%, 80%)" }}
          >
            <Users className="w-4 h-4" />
            Family Members
          </Link>
        </nav>

        <div className="p-4 border-t" style={{ borderColor: "hsl(20, 15%, 20%)" }}>
          <div className="px-3 py-2 text-xs mb-3" style={{ color: "hsl(20, 10%, 55%)" }}>
            {session?.user?.email}
          </div>
          <form action={async () => {
            "use server";
            await signOut({ redirectTo: "/admin/login" });
          }}>
            <button
              type="submit"
              className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm transition-colors hover:bg-white/10"
              style={{ color: "hsl(40, 12%, 80%)" }}
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </form>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
