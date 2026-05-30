import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const revalidate = 60;

export async function GET() {
  const [people, parentLinks, partnerships] = await Promise.all([
    db.person.findMany({
      where: { isPrivate: false },
      orderBy: { createdAt: "asc" },
    }),
    db.parentChild.findMany({
      where: {
        parent: { isPrivate: false },
        child: { isPrivate: false },
      },
    }),
    db.partnership.findMany({
      where: {
        partner1: { isPrivate: false },
        partner2: { isPrivate: false },
      },
    }),
  ]);

  return NextResponse.json({ people, parentLinks, partnerships });
}
