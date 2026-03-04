import { z } from "zod";

export const createInviteSchema = z.object({
  body: z.object({
    email: z.string().trim().email("Valid email is required"),
    inviteType: z.enum(["INTERNAL", "EXTERNAL"], {
      errorMap: () => ({ message: "inviteType must be INTERNAL or EXTERNAL" }),
    }),
  }),
});