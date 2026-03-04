import nodemailer from "nodemailer";

const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);


const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;

export const MAIL_FROM = process.env.MAIL_FROM || SMTP_USER;

export function getTransporter() {
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error(
      "Missing env vars: SMTP_HOST, SMTP_USER, SMTP_PASS (and optional SMTP_PORT, MAIL_FROM)"
    );
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465, 
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}