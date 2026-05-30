import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPersonName(person: { firstName: string; lastName: string; maidenName?: string | null }): string {
  const name = `${person.firstName} ${person.lastName}`;
  if (person.maidenName) return `${name} (née ${person.maidenName})`;
  return name;
}

export function formatLifespan(birthDate?: string | null, deathDate?: string | null): string {
  if (!birthDate && !deathDate) return "";
  const birth = birthDate ?? "?";
  if (!deathDate) return birth;
  return `${birth} – ${deathDate}`;
}
