import { z } from "zod";


const requiredString = (fieldName) =>
  z
    .string({
      required_error: `${fieldName} is required`,
      invalid_type_error: `${fieldName} is required`,
    })
    .trim()
    .min(1, `${fieldName} is required`);

const emailField = z
  .string({
    required_error: "Email is required",
    invalid_type_error: "Email is required",
  })
  .trim()
  .min(1, "Email is required")
  .email("Enter a valid email");

const passwordField = z
  .string({
    required_error: "Password is required",
    invalid_type_error: "Password is required",
  })
  .min(1, "Password is required")
  .min(6, "Password must be at least 6 characters");

export const registerAdminSchema = z.object({
  body: z.object({
    name: requiredString("Name"),
    email: emailField,
    password: passwordField,
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: emailField,
    password: requiredString("Password"),
  }),
});

export const registerSubuserSchema = z.object({
  body: z.object({
    token: requiredString("Token"),
    password: passwordField,
    name: requiredString("Name"),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: emailField,
  }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    token: requiredString("Token"),
    password: passwordField,
  }),
});


export const verifyEmailQuerySchema = z.object({
  query: z.object({
    token: requiredString("Token"),
  }),
});