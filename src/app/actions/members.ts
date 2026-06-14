"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { personSchema, parentChildSchema, partnershipSchema } from "@/lib/validations";

async function requireAdmin() {
  const session = await auth();
  if (!session) redirect("/admin/login");
}

export async function createPerson(formData: FormData) {
  await requireAdmin();
  const raw = Object.fromEntries(formData.entries());
  const data = personSchema.parse({
    ...raw,
    isLiving: raw.isLiving === "true",
    isPrivate: raw.isPrivate === "true",
  });
  const person = await db.person.create({ data });
  revalidatePath("/admin/members");
  revalidatePath("/api/tree");
  redirect(`/admin/members/${person.id}`);
}

export async function updatePerson(id: string, formData: FormData) {
  await requireAdmin();
  const raw = Object.fromEntries(formData.entries());
  const data = personSchema.parse({
    ...raw,
    isLiving: raw.isLiving === "true",
    isPrivate: raw.isPrivate === "true",
  });
  await db.person.update({ where: { id }, data });
  revalidatePath(`/admin/members/${id}`);
  revalidatePath("/api/tree");
}

export async function deletePerson(id: string) {
  await requireAdmin();
  await db.parentChild.deleteMany({
    where: { OR: [{ parentId: id }, { childId: id }] },
  });
  await db.partnership.deleteMany({
    where: { OR: [{ partner1Id: id }, { partner2Id: id }] },
  });
  await db.person.delete({ where: { id } });
  revalidatePath("/admin/members");
  revalidatePath("/api/tree");
  redirect("/admin/members");
}

export async function addParent(data: { childId: string; parentId: string; relType: string }) {
  await requireAdmin();
  const validated = parentChildSchema.parse(data);
  await db.parentChild.create({ data: validated });
  revalidatePath(`/admin/members/${data.childId}`);
  revalidatePath("/api/tree");
}

export async function removeParent(id: string, personId: string) {
  await requireAdmin();
  await db.parentChild.delete({ where: { id } });
  revalidatePath(`/admin/members/${personId}`);
  revalidatePath("/api/tree");
}

export async function addPartnership(data: {
  partner1Id: string;
  partner2Id: string;
  type: string;
  status: string;
  startDate?: string;
  endDate?: string;
}) {
  await requireAdmin();
  const validated = partnershipSchema.parse(data);
  await db.partnership.create({ data: validated });
  revalidatePath(`/admin/members/${data.partner1Id}`);
  revalidatePath("/api/tree");
}

export async function removePartnership(id: string, personId: string) {
  await requireAdmin();
  await db.partnership.delete({ where: { id } });
  revalidatePath(`/admin/members/${personId}`);
  revalidatePath("/api/tree");
}

export async function addChild(data: { parentId: string; childId: string; relType: string }) {
  await requireAdmin();
  const validated = parentChildSchema.parse(data);
  await db.parentChild.create({ data: validated });
  revalidatePath(`/admin/members/${data.parentId}`);
  revalidatePath("/api/tree");
}

export async function removeChild(id: string, personId: string) {
  await requireAdmin();
  await db.parentChild.delete({ where: { id } });
  revalidatePath(`/admin/members/${personId}`);
  revalidatePath("/api/tree");
}
