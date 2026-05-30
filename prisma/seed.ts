import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";
import path from "path";

const dbPath = path.join(process.cwd(), "prisma", "dev.db");
const url = `file:${dbPath.split("\\").join("/")}`;
const adapter = new PrismaBetterSqlite3({ url });
const prisma = new PrismaClient({ adapter });

async function main() {
  const existingAdmin = await prisma.adminUser.findFirst();
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash("admin123", 12);
    await prisma.adminUser.create({
      data: { email: "admin@family.local", passwordHash },
    });
    console.log("Admin created: admin@family.local / admin123");
  } else {
    console.log("Admin already exists, skipping.");
  }

  const existingPeople = await prisma.person.count();
  if (existingPeople === 0) {
    const grandfather = await prisma.person.create({
      data: { firstName: "Abdul", lastName: "Rahman", gender: "MALE", birthDate: "1940", birthPlace: "Dhaka, Bangladesh", isLiving: false },
    });
    const grandmother = await prisma.person.create({
      data: { firstName: "Fatima", lastName: "Rahman", gender: "FEMALE", birthDate: "1945", birthPlace: "Dhaka, Bangladesh", isLiving: true },
    });
    await prisma.partnership.create({
      data: { partner1Id: grandfather.id, partner2Id: grandmother.id, type: "MARRIAGE", status: "WIDOWED", startDate: "1962" },
    });

    const father = await prisma.person.create({
      data: { firstName: "Mohammad", lastName: "Rahman", gender: "MALE", birthDate: "1965", birthPlace: "Dhaka, Bangladesh", isLiving: true },
    });
    const mother = await prisma.person.create({
      data: { firstName: "Ayesha", lastName: "Rahman", maidenName: "Begum", gender: "FEMALE", birthDate: "1968", birthPlace: "Chittagong, Bangladesh", isLiving: true },
    });
    await prisma.parentChild.create({ data: { parentId: grandfather.id, childId: father.id } });
    await prisma.parentChild.create({ data: { parentId: grandmother.id, childId: father.id } });
    await prisma.partnership.create({
      data: { partner1Id: father.id, partner2Id: mother.id, type: "MARRIAGE", status: "CURRENT", startDate: "1990" },
    });

    const child1 = await prisma.person.create({
      data: { firstName: "Morshed", lastName: "Rahman", gender: "MALE", birthDate: "1995", isLiving: true },
    });
    const child2 = await prisma.person.create({
      data: { firstName: "Nadia", lastName: "Rahman", gender: "FEMALE", birthDate: "1998", isLiving: true },
    });
    await prisma.parentChild.createMany({
      data: [
        { parentId: father.id, childId: child1.id },
        { parentId: mother.id, childId: child1.id },
        { parentId: father.id, childId: child2.id },
        { parentId: mother.id, childId: child2.id },
      ],
    });

    console.log("Sample family seeded (3 generations, 6 people).");
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
