import { z } from "zod";

export const personSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  maidenName: z.string().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  birthDate: z.string().optional(),
  deathDate: z.string().optional(),
  birthPlace: z.string().optional(),
  biography: z.string().optional(),
  photoUrl: z.string().url().optional().or(z.literal("")),
  isLiving: z.boolean().default(true),
  isPrivate: z.boolean().default(false),
});

export const parentChildSchema = z.object({
  parentId: z.string().min(1),
  childId: z.string().min(1),
  relType: z.enum(["BIOLOGICAL", "ADOPTED", "STEP"]).default("BIOLOGICAL"),
});

export const partnershipSchema = z.object({
  partner1Id: z.string().min(1),
  partner2Id: z.string().min(1),
  type: z.enum(["MARRIAGE", "CIVIL_UNION", "UNMARRIED"]).default("MARRIAGE"),
  status: z.enum(["CURRENT", "DIVORCED", "WIDOWED", "SEPARATED"]).default("CURRENT"),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export type PersonInput = z.infer<typeof personSchema>;
export type ParentChildInput = z.infer<typeof parentChildSchema>;
export type PartnershipInput = z.infer<typeof partnershipSchema>;
