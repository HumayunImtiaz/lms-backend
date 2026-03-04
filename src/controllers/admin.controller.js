import Invite from "../models/Invite.model.js";
import Admin from "../models/Admin.model.js";
import Subuser from "../models/Subuser.model.js";

export async function listSubusers(req, res) {
  try {
    const adminId = req.user.id;
    const status = String(req.query.status || "ACTIVE").toUpperCase();

    const filter = { adminId };

    if (status === "ACTIVE") filter.deletedAt = null;
    else if (status === "DELETED") filter.deletedAt = { $ne: null };

    const subusers = await Subuser.find(filter)
      .select("_id email name status deletedAt createdAt lastLoginAt")
      .sort({ createdAt: -1 });

    return res.json({ ok: true, count: subusers.length, subusers });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}

export async function deleteSubuser(req, res) {
  try {
    const adminId = req.user.id;
    const { subuserId } = req.params;

    const subuser = await Subuser.findOne({ _id: subuserId, adminId });
    if (!subuser) {
      return res.status(404).json({ ok: false, message: "Subuser not found" });
    }

    if (subuser.status === "DELETED") {
      return res.json({ ok: true, message: "Subuser already deleted" });
    }

    subuser.status = "DELETED";
    subuser.deletedAt = new Date();
    await subuser.save();

    return res.json({ ok: true, message: "Subuser deleted" });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}

export async function restoreSubuser(req, res) {
  try {
    const adminId = req.user.id;
    const { subuserId } = req.params;

    const subuser = await Subuser.findOne({ _id: subuserId, adminId });
    if (!subuser) {
      return res.status(404).json({ ok: false, message: "Subuser not found" });
    }

    if (subuser.status !== "DELETED") {
      return res.json({ ok: true, message: "Subuser is not deleted" });
    }

    subuser.status = "ACTIVE";
    subuser.deletedAt = null;
    await subuser.save();

    return res.json({ ok: true, message: "Subuser restored" });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}

export async function permanentDeleteSubuser(req, res) {
  try {
    const adminId = req.user.id;
    const { subuserId } = req.params;

    const subuser = await Subuser.findOne({ _id: subuserId, adminId });
    if (!subuser) return res.status(404).json({ ok: false, message: "Subuser not found" });

    await Invite.deleteMany({ adminId, email: subuser.email });
    await Subuser.deleteOne({ _id: subuserId });

    return res.json({ ok: true, message: "Subuser permanently deleted" });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}

export async function deleteAdminSelf(req, res) {
  try {
    const adminId = req.user.id;

    const admin = await Admin.findById(adminId);
    if (!admin) {
      return res.status(404).json({ ok: false, message: "Admin not found" });
    }

    if (admin.status === "DELETED") {
      return res.json({ ok: true, message: "Admin already deleted" });
    }

    const now = new Date();

    
    admin.status = "DELETED";
    admin.deletedAt = now;
    await admin.save();

 
    await Subuser.updateMany(
      { adminId: admin._id, deletedAt: null },
      { $set: { status: "DELETED", deletedAt: now } }
    );

    return res.json({ ok: true, message: "Admin deleted with subusers" });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}

export async function permanentDeleteAdminSelf(req, res) {
  try {
    const adminId = req.user.id;

    const admin = await Admin.findById(adminId);
    if (!admin) {
      return res.status(404).json({ ok: false, message: "Admin not found" });
    }

    
    await Invite.deleteMany({ adminId });

    
    await Subuser.deleteMany({ adminId });

    
    await Admin.deleteOne({ _id: adminId });

    return res.json({ ok: true, message: "Admin permanently deleted with subusers" });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}