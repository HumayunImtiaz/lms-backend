import { Router } from "express";
import {
  registerAdmin,
  verifyEmail,
  login,
  registerSubuser,
  forgotPassword,
  resetPassword,
} from "../controllers/auth.controller.js";
import authMiddleware from "../middlewares/auth.middleware.js";
import adminOnly from "../middlewares/admin.middleware.js";
import { sendMail } from "../services/mail.service.js";

import { validateZod } from "../middlewares/validateZod.middleware.js";
import {
  registerAdminSchema,
  loginSchema,
  registerSubuserSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailQuerySchema,
} from "../validations/auth.validation.js";

const router = Router();

router.post("/register-admin", validateZod(registerAdminSchema), registerAdmin);
router.get("/verify-email", validateZod(verifyEmailQuerySchema), verifyEmail);
router.post("/login", validateZod(loginSchema), login);
router.post("/forgot-password", validateZod(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", validateZod(resetPasswordSchema), resetPassword);
router.post("/register-subuser", validateZod(registerSubuserSchema), registerSubuser);

router.get("/me", authMiddleware, (req, res) => {
  res.json({ ok: true, user: req.user });
});

router.get("/admin-check", authMiddleware, adminOnly, (req, res) => {
  res.json({ ok: true, message: "Admin access granted" });
});

router.get("/dev/test-email", async (req, res) => {
  try {
    const to = String(req.query.to || "").trim();
    if (!to) return res.status(400).json({ ok: false, message: "to is required" });

    const info = await sendMail({
      to,
      subject: "LMS Test Email ",
      html: "<h3>Mail setup working </h3>",
      text: "Mail setup working ",
    });

    return res.json({ ok: true, message: "Email sent", messageId: info.messageId });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
});

export default router;