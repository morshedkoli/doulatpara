import { db } from "@/lib/db";
import AnimatedHome from "@/components/home/AnimatedHome";

export default async function Home() {
  const count = await db.person.count({ where: { isPrivate: false } });
  return <AnimatedHome memberCount={count} />;
}
