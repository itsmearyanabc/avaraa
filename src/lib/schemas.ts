import { z } from "zod";
import { isoDay, parseDay } from "./format";

/* Validation messages are written the way we would say them. Shared by every form. */
const today = () => isoDay(new Date());
export const PHONE = /^(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/;

export const dateSoon = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")
  .refine((v) => v >= today(), "That day has already happened");
export const personName = z
  .string()
  .trim()
  .min(2, "Tell us what to call you")
  .max(80, "That's a long one. Try a shorter version");
export const email = z.string().trim().pipe(z.email("That doesn't look like an email address"));
export const phone = z.string().trim().regex(PHONE, "Use a 10-digit Indian mobile number");
export const password = z.string().min(10, "Use at least 10 characters").max(128, "Keep it under 128 characters");

export const signInSchema = z.object({ email, password: z.string().min(1, "Enter your password") });
export const signUpSchema = z.object({
  name: personName,
  email,
  password,
  terms: z.literal(true, "Please read and accept the terms"),
});

/** For someone who has signed in with Google, or whose sign-up was cut off. */
export const agreeSchema = signUpSchema.pick({ name: true, terms: true });
export const emailSchema = z.object({ email });
export const newPasswordSchema = z.object({ password });

export const customActivitySchema = z.object({
  title: z.string().trim().min(3, "Give it a name").max(70, "Keep it short"),
  slot: z.enum(["morning", "afternoon", "evening", "night"]),
  hours: z
    .number("How long will it take?")
    .min(0.5, "At least half an hour")
    .max(12, "That is more than a day's worth"),
  cost: z.number("Use 0 if it's free").min(0, "Use 0 if it's free").max(200_000, "That looks too high"),
});

const contact = { name: personName, contactBy: z.enum(["email", "phone"]), email: z.string(), phone: z.string() };
/** Only the contact method that was chosen has to be filled in. These run even while other fields are wrong, so every problem shows at once. */
const always = { when: () => true };
const emailIfChosen = (v: { contactBy?: string; email?: string }) =>
  v.contactBy !== "email" || email.safeParse(v.email).success;
const phoneIfChosen = (v: { contactBy?: string; phone?: string }) =>
  v.contactBy !== "phone" || phone.safeParse(v.phone).success;

export const quoteSchema = z
  .object({
    destination: z.string().min(1, "Pick a place"),
    startDate: dateSoon,
    days: z.number().int().min(1).max(30),
    travellers: z.number().int().min(1).max(50),
    budget: z.number("Add a rough budget").min(1000, "Try ₹1,000 or more").max(5_000_000, "That looks too high"),
    notes: z.string().max(600, "Keep it under 600 characters"),
    agencySlugs: z.array(z.string()).min(1, "Choose at least one agency"),
    ...contact,
    consent: z.literal(true, "They can't reply without this"),
  })
  .refine(emailIfChosen, { path: ["email"], message: "That doesn't look like an email address", ...always })
  .refine(phoneIfChosen, { path: ["phone"], message: "Use a 10-digit Indian mobile number", ...always });

export const staySchema = z
  .object({
    from: dateSoon,
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
    room: z.string().min(1, "Choose a room"),
    guests: z.number().int().min(1).max(20),
  })
  .refine((v) => !v.to || !v.from || v.to > v.from, {
    path: ["to"],
    message: "Check out has to be after check in",
    ...always,
  });

export const guestSchema = z.object({
  name: personName,
  email,
  phone,
  agree: z.literal(true, "Please read and accept the terms"),
});
export const nights = (from: string, to: string) =>
  from && to && to > from ? Math.round((+parseDay(to) - +parseDay(from)) / 864e5) : 0;

export const reportSchema = z.object({
  kind: z.string().min(1, "Choose what this is about"),
  details: z
    .string()
    .trim()
    .min(20, "A little more detail helps. Twenty characters or so")
    .max(2000, "Keep it under 2,000 characters"),
  contact: z.union([z.literal(""), email]),
});

export const partnerSchema = z.object({
  business: z.string().trim().min(2, "What is it called?").max(100, "Keep it under 100 characters"),
  kind: z.string().min(1, "Choose one"),
  city: z.string().trim().min(2, "Where are you based?").max(80, "Keep it under 80 characters"),
  email,
  about: z.string().trim().min(20, "Tell us a little more").max(1000, "Keep it under 1,000 characters"),
});

export const profileSchema = z.object({ name: personName, email });
