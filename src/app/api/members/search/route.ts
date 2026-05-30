import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const people = await db.person.findMany({
    where: {
      OR: [
        { firstName: { contains: q } },
        { lastName: { contains: q } },
      ],
    },
    take: 10,
    orderBy: { firstName: "asc" },
  });
  return NextResponse.json(people);
}
