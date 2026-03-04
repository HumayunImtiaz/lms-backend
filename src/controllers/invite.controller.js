import Invite from "../models/Invite.model.js";
import { generateToken, sha256 } from "../utils/crypto.js";
import { sendMail } from "../services/mail.service.js";
import { inviteTpl } from "../utils/mailTemplates.js";
import env from "../config/env.js";
import { sendResponse } from "../utils/sendResponse.js";
import Subuser from "../models/Subuser.model.js";
import Admin from "../models/Admin.model.js";

export async function createInvite(req, res) {
  try {
    const { email, inviteType } = req.validated.body;

    const cleanEmail = String(email).toLowerCase();
    const type = String(inviteType).toUpperCase();

    const adminId = req.user.id;


    const already = await Invite.findOne({ adminId, email: cleanEmail, status: "PENDING" });
    if (already) {
      return sendResponse(res, 409, "error", null, "Invite already pending for this email");
    }

   
    const existingSubuser = await Subuser.findOne({
      adminId,
      email: cleanEmail,
      status: { $in: ["PENDING_VERIFY", "ACTIVE", "SUSPENDED"] },
    }).select("_id email status");

    if (existingSubuser) {
      return sendResponse(res, 409, "error", null, "Subuser already exists with this email");
    }

   
  

    const rawToken = generateToken();
    const tokenHash = sha256(rawToken);
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

    const invite = await Invite.create({
      adminId,
      email: cleanEmail,
      inviteType: type,
      status: "PENDING",
      tokenHash,
      expiresAt,
    });

    const inviteLink = `${env.APP_URL}/invite?token=${rawToken}`;
    const tpl = inviteTpl({ inviteType: type, link: inviteLink });

    await sendMail({
      to: cleanEmail,
      subject: tpl.subject,
      html: tpl.html,
      text: tpl.text,
    });

    return sendResponse(
      res,
      201,
      "success",
      {
        inviteId: invite._id,
        expiresAt,
        ...(process.env.NODE_ENV !== "production" && { inviteLink }),
      },
      "Invite created"
    );
  } catch (err) {
    return sendResponse(res, 500, "error", null, err.message || "Something went wrong");
  }
}


export async function verifyInvite(req, res) {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({ ok: false, message: "token is required" });
    }

    const tokenHash = sha256(String(token));
    const invite = await Invite.findOne({ tokenHash });

    if (!invite) {
      return res.status(400).json({ ok: false, message: "Invalid invite token" });
    }

    if (invite.status === "CANCELLED") {
      return res.status(403).json({ ok: false, message: "Invite cancelled by admin. Please contact admin." });
    }

    if (invite.status === "ACCEPTED") {
      return res.status(400).json({ ok: false, message: "Invite already used" });
    }

      if (invite.expiresAt.getTime() < Date.now()) {
    invite.status = "EXPIRED";
    await invite.save();
    return res.status(400).json({ ok: false, message: "Invite expired" });
  }

    return res.json({
      ok: true,
      message: "Invite valid",
      email: invite.email,
      inviteType: invite.inviteType,
      adminId: invite.adminId,
      inviteId: invite._id,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}



export async function cancelInvite(req, res) {
  try {
    const { id } = req.params;
    const adminId = req.user.id;

    const invite = await Invite.findOne({ _id: id, adminId });
    if (!invite) {
      return res.status(404).json({ ok: false, message: "Invite not found" });
    }

    if (invite.status === "CANCELLED") {
      return res.json({ ok: true, message: "Invite already cancelled" });
    }

    if (invite.status === "ACCEPTED") {
      return res.status(400).json({ ok: false, message: "Invite already used, cannot cancel" });
    }

    if (invite.expiresAt.getTime() < Date.now()) {
      invite.status = "EXPIRED";
      await invite.save();
      return res.status(400).json({ ok: false, message: "Invite already expired" });
    }

    invite.status = "CANCELLED";
    invite.cancelledAt = new Date();
    await invite.save();

    return res.json({ ok: true, message: "Invite cancelled" });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}


export async function resendInvite(req, res) {
  try {
    const { id } = req.params;
    const adminId = req.user.id;

    const invite = await Invite.findOne({ _id: id, adminId });
    if (!invite) return res.status(404).json({ ok: false, message: "Invite not found" });

    if (invite.status === "ACCEPTED") return res.status(400).json({ ok: false, message: "Invite already used" });
    if (invite.status === "CANCELLED") return res.status(400).json({ ok: false, message: "Invite cancelled. Create new invite." });

    const rawToken = generateToken();
    invite.tokenHash = sha256(rawToken);
    invite.status = "PENDING";
    invite.usedAt = null;
    invite.cancelledAt = null;
    invite.subuserId = null;
    invite.expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
    await invite.save();

    const inviteLink = `${env.APP_URL}/invite?token=${rawToken}`;

    const tpl = inviteTpl({ inviteType: invite.inviteType, link: inviteLink });
    await sendMail({ to: invite.email, subject: tpl.subject, html: tpl.html, text: tpl.text });

    const response = { ok: true, message: "Invite resent", expiresAt: invite.expiresAt, inviteLink: null };
    if (process.env.NODE_ENV !== "production") response.inviteLink = inviteLink;

    return res.json(response);
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}


export async function listInvites(req, res) {
  try {
    const adminId = req.user.id;
    const status = String(req.query.status || "PENDING").toUpperCase(); // PENDING | ACCEPTED | CANCELLED | EXPIRED | ALL

    const filter = { adminId };
    if (status !== "ALL") filter.status = status;

    const invites = await Invite.find(filter)
      .select("_id email inviteType status expiresAt usedAt cancelledAt createdAt")
      .sort({ createdAt: -1 });

    return res.json({ ok: true, count: invites.length, invites });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}


export async function deleteInvite(req, res) {
  try {
    const adminId = req.user.id;
    const { id } = req.params;

    const invite = await Invite.findOne({ _id: id, adminId });
    if (!invite) return res.status(404).json({ ok: false, message: "Invite not found" });

    await Invite.deleteOne({ _id: id });

    return res.json({ ok: true, message: "Invite deleted" });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}