import { getTransporter, MAIL_FROM } from "../config/mail.js";

export async function sendMail({ to, subject, html, text }) {
  if (!to || !subject || (!html && !text)) {
    throw new Error("sendMail requires: to, subject, and html or text");
  }

  const transporter = getTransporter();

  return transporter.sendMail({
    from: MAIL_FROM,
    to,
    subject,
    html,
    text,
  });
}