import jwt from "jsonwebtoken";
import env from "../config/env.js";
import Admin from "../models/Admin.model.js";
import Subuser from "../models/Subuser.model.js";

export default async function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [type, token] = header.split(" ");

    if (type !== "Bearer" || !token) {
      return res.status(401).json({ ok: false, message: "Missing Bearer token" });
    }

    const payload = jwt.verify(token, env.JWT_SECRET);


    let user = await Admin.findById(payload.id).select("_id status email name");
    if (user) user = { ...user.toObject(), role: "ADMIN" };

    if (!user) {
      user = await Subuser.findById(payload.id).select("_id status email name adminId");
      if (user) user = { ...user.toObject(), role: "SUBUSER" };
    }
    if (!user) {
      return res.status(401).json({ ok: false, message: "User not found" });
    }

    if (user.status !== "ACTIVE") {
      const msg =
        user.status === "DELETED"
          ? "Your record has been deleted. Contact admin."
          : "Your account is not active. Please verify your email.";
      return res.status(403).json({ ok: false, message: msg });
    }

    // req.user payload style (same as before)
    req.user = { id: user._id.toString(), role: user.role };

    // optional: full user doc for controllers
    req.userDoc = user;

    return next();
  } catch (err) {
    return res.status(401).json({ ok: false, message: "Invalid/Expired token" });
  }
}
