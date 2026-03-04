import { Router } from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import adminOnly from "../middlewares/admin.middleware.js";

import { validateZod } from "../middlewares/validateZod.middleware.js";
import { createInviteSchema } from "../validations/invite.validation.js";

import {
  createInvite,
  cancelInvite,
  verifyInvite,
  resendInvite,
  listInvites,
  deleteInvite,
} from "../controllers/invite.controller.js";

const router = Router();

// Admin only
router.post("/", authMiddleware, adminOnly, validateZod(createInviteSchema), createInvite);
router.patch("/:id/cancel", authMiddleware, adminOnly, cancelInvite);
router.patch("/:id/resend", authMiddleware, adminOnly, resendInvite);
router.get("/", authMiddleware, adminOnly, listInvites);
router.delete("/:id", authMiddleware, adminOnly, deleteInvite);

// Public (subuser link open)
router.get("/verify", verifyInvite);

export default router;