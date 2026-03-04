import { Router } from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import adminOnly from "../middlewares/admin.middleware.js";
import { listSubusers, deleteSubuser, restoreSubuser, permanentDeleteSubuser, deleteAdminSelf, permanentDeleteAdminSelf, } from "../controllers/admin.controller.js";


const router = Router();

router.get("/subusers", authMiddleware, adminOnly, listSubusers);
router.delete("/subusers/:subuserId", authMiddleware, adminOnly, deleteSubuser);
router.patch("/subusers/:subuserId/restore", authMiddleware, adminOnly, restoreSubuser);
router.delete("/subusers/:subuserId/permanent", authMiddleware, adminOnly, permanentDeleteSubuser);
router.delete("/me", authMiddleware, deleteAdminSelf);
router.delete("/me/permanent", authMiddleware, permanentDeleteAdminSelf);


export default router;
