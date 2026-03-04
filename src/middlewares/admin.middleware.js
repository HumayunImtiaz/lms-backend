export default function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== "ADMIN") {
    return res.status(403).json({ ok: false, message: "Admin access only" });
  }
  return next();
}
