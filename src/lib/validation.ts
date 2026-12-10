import { z } from "zod";

// Uzbek numbers: +998 and 9 digits.
export const phoneSchema = z
  .string()
  .transform((s) => "+" + s.replace(/\D/g, ""))
  .refine((s) => /^\+998\d{9}$/.test(s), "invalidPhone");

const email = z.string().trim().toLowerCase().email("invalidEmail").max(120);
const optionalEmail = z.preprocess((v) => (v === "" || v == null ? undefined : v), email.optional());

export const reservationSchema = z.object({
  branchId: z.coerce.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  guests: z.coerce.number().int().min(1).max(20),
  tableId: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().positive().optional()),
  name: z.string().trim().min(2, "tooShort").max(80),
  phone: phoneSchema,
  email: optionalEmail,
  comment: z.string().trim().max(500).optional(),
  consent: z.literal(true, { message: "consent" }),
  locale: z.enum(["ru", "uz", "en"]).default("ru"),
  website: z.string().max(0).optional(), // honeypot: must stay empty
});

export const feedbackSchema = z.object({
  topic: z.enum(["ORDER", "BOOKING", "COMPLAINT", "OTHER"], { message: "required" }),
  name: z.string().trim().min(2, "tooShort").max(80),
  // the field is pre-filled with "+998 ": digits-only "998" (or nothing) means "not given"
  phone: z.preprocess((v) => (typeof v !== "string" || /^(998)?$/.test(v.replace(/\D/g, "")) ? undefined : v), phoneSchema.optional()),
  email,
  message: z.string().trim().min(10, "tooShort").max(2000),
  consent: z.literal(true, { message: "consent" }),
  branchId: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().positive().optional()),
  locale: z.enum(["ru", "uz", "en"]).default("ru"),
  website: z.string().max(0).optional(),
});

/** Zod issues → { field: messageKey } for the form UI. */
export const fieldErrors = (e: z.ZodError) =>
  Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message in KNOWN ? i.message : "required"]));
const KNOWN = { invalidPhone: 1, invalidEmail: 1, tooShort: 1, consent: 1, required: 1, pastTime: 1 };
