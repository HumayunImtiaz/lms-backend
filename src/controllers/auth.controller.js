import Token from "../models/Token.model.js";
import Invite from "../models/Invite.model.js";
import Subuser from "../models/Subuser.model.js";
import Admin from "../models/Admin.model.js";
import { sendResponse } from "../utils/sendResponse.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { generateToken, sha256 } from "../utils/crypto.js";

import jwt from "jsonwebtoken";
import env from "../config/env.js";

import { sendMail } from "../services/mail.service.js";
import { verifyEmailTpl, subuserCreatedTpl } from "../utils/mailTemplates.js";

export async function registerAdmin(req, res) {
  try {
    const { email, password, name } = req.validated.body;

    const cleanEmail = String(email).toLowerCase();

    const exists =
      (await Admin.findOne({ email: cleanEmail })) ||
      (await Subuser.findOne({ email: cleanEmail }));

    if (exists) {
      return sendResponse(res, 409, "error", null, "Email already exists");
    }

    const admin = await Admin.create({
      name: String(name),
      email: cleanEmail,
      passwordHash: await hashPassword(password),
      status: "PENDING_VERIFY",
    });

    const rawToken = generateToken();

    await Token.create({
      userId: admin._id,
      type: "EMAIL_VERIFY",
      tokenHash: sha256(rawToken),
      expiresAt: new Date(Date.now() + 86400000), // 24h
    });

    const verifyLink = `${env.APP_URL}/verify-email?token=${rawToken}`;
    const tpl = verifyEmailTpl({ name: admin.name, link: verifyLink });

    await sendMail({
      to: admin.email,
      subject: tpl.subject,
      html: tpl.html,
      text: tpl.text,
    });

    return sendResponse(
      res,
      201,
      "success",
      {
        ...(process.env.NODE_ENV !== "production" && { verifyLink }),
      },
      "Admin registered. Please verify email."
    );
  } catch (err) {
    console.error(err);
    return sendResponse(res, 500, "error", null, "Something went wrong");
  }
}

export async function verifyEmail(req, res) {
  try {
    const { token } = req.validated.query;

    const tokenHash = sha256(String(token));

    const record = await Token.findOne({
      type: "EMAIL_VERIFY",
      tokenHash,
    });

    if (!record) {
      return sendResponse(res, 400, "error", null, "Invalid verification token");
    }

    // scanner/prefetch safe behavior
    if (record.usedAt) {
      return sendResponse(res, 200, "success", null, "Email verified successfully");
    }

    if (record.expiresAt.getTime() < Date.now()) {
      return sendResponse(res, 400, "error", null, "Token expired");
    }

    let user = await Admin.findById(record.userId);
    if (!user) user = await Subuser.findById(record.userId);

    if (!user) {
      return sendResponse(res, 404, "error", null, "User not found");
    }

    if (user.status === "DELETED") {
      return sendResponse(res, 403, "error", null, "Account deleted. Contact admin.");
    }

    user.status = "ACTIVE";
    await user.save();

    record.usedAt = new Date();
    await record.save();

    return sendResponse(res, 200, "success", null, "Email verified successfully");
  } catch (err) {
    return sendResponse(res, 500, "error", null, err.message || "Something went wrong");
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.validated.body;

    const cleanEmail = String(email).toLowerCase();

    let user = await Admin.findOne({ email: cleanEmail });
    let loginRole = user ? "ADMIN" : null;

    if (!user) {
      user = await Subuser.findOne({ email: cleanEmail });
      if (user) loginRole = "SUBUSER";
    }

    if (!user) {
      return sendResponse(res, 401, "error", null, "Invalid credentials");
    }

    if (user.status !== "ACTIVE") {
      return sendResponse(
        res,
        403,
        "error",
        null,
        user.status === "DELETED"
          ? "Your record has been deleted. Contact admin."
          : "Please verify your email first."
      );
    }

    const isPasswordValid = await comparePassword(password, user.passwordHash);
    if (!isPasswordValid) {
      return sendResponse(res, 401, "error", null, "Invalid credentials");
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = jwt.sign(
      { id: user._id.toString(), role: loginRole },
      env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return sendResponse(
      res,
      200,
      "success",
      {
        token,
        user: {
          id: user._id,
          email: user.email,
          role: loginRole,
          name: user.name,
        },
      },
      "Login successful"
    );
  } catch (err) {
    return sendResponse(res, 500, "error", null, err.message || "Something went wrong");
  }
}

export async function registerSubuser(req, res) {
  try {
    const { token, password, name = "" } = req.validated.body;

    const tokenHash = sha256(String(token));

    const invite = await Invite.findOne({ tokenHash });
    if (!invite) {
      return sendResponse(res, 400, "error", null, "Invalid invite token");
    }

    if (invite.status === "CANCELLED") {
      return sendResponse(
        res,
        403,
        "error",
        null,
        "Invite cancelled by admin. Please contact admin."
      );
    }

    if (invite.status === "ACCEPTED") {
      return sendResponse(res, 400, "error", null, "Invite already used");
    }

    if (invite.expiresAt.getTime() < Date.now()) {
      invite.status = "EXPIRED";
      await invite.save();
      return sendResponse(res, 400, "error", null, "Invite expired");
    }

    const email = String(invite.email).toLowerCase().trim();

    const exists =
      (await Subuser.findOne({ email })) ||
      (await Admin.findOne({ email }));

    if (exists) {
      return sendResponse(res, 409, "error", null, "User already exists with this email");
    }

    const passwordHash = await hashPassword(password);

    const subuser = await Subuser.create({
      email,
      passwordHash,
      adminId: invite.adminId,
      status: "PENDING_VERIFY",
      name,
    });

    // create verify token for subuser
    const rawVerify = generateToken();
    const verifyHash = sha256(rawVerify);
    const verifyExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await Token.create({
      userId: subuser._id,
      type: "EMAIL_VERIFY",
      tokenHash: verifyHash,
      expiresAt: verifyExpiresAt,
    });

    const verifyLink = `${env.APP_URL}/verify-email?token=${rawVerify}`;
    const tplVerify = verifyEmailTpl({ name: subuser.name, link: verifyLink });

    await sendMail({
      to: subuser.email,
      subject: tplVerify.subject,
      html: tplVerify.html,
      text: tplVerify.text,
    });

    invite.status = "ACCEPTED";
    invite.usedAt = new Date();
    invite.subuserId = subuser._id;
    await invite.save();

    const admin = await Admin.findById(invite.adminId).select("email name");

    if (admin?.email) {
      const tpl = subuserCreatedTpl({
        adminName: admin.name,
        subuserEmail: subuser.email,
        subuserName: subuser.name,
      });

      await sendMail({
        to: admin.email,
        subject: tpl.subject,
        html: tpl.html,
        text: tpl.text,
      });
    }

    return sendResponse(
      res,
      201,
      "success",
      { subuserId: subuser._id },
      "Subuser registered successfully"
    );
  } catch (err) {
    return sendResponse(res, 500, "error", null, err.message || "Something went wrong");
  }
}

export async function forgotPassword(req, res) {
  try {
    const { email } = req.validated.body;

    const cleanEmail = String(email).toLowerCase();

    const user =
      (await Admin.findOne({ email: cleanEmail }).select("_id email name")) ||
      (await Subuser.findOne({ email: cleanEmail }).select("_id email name"));

    if (user) {
      const rawToken = generateToken();
      const tokenHash = sha256(rawToken);

      await Token.create({
        userId: user._id,
        type: "PASSWORD_RESET",
        tokenHash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
      });

      const resetLink = `${env.APP_URL}/reset-password?token=${rawToken}`;

      await sendMail({
        to: user.email,
        subject: "Reset your password",
        html: `
          <p>Hi ${user.name || "User"},</p>
          <p>Click the link below to reset your password:</p>
          <p><a href="${resetLink}">${resetLink}</a></p>
          <p>This link will expire in 1 hour.</p>
        `,
        text: `Reset your password: ${resetLink} (valid for 1 hour)`,
      });
    }

    return sendResponse(
      res,
      200,
      "success",
      null,
      "If this email exists, a password reset link will be sent."
    );
  } catch (err) {
    return sendResponse(res, 500, "error", null, err.message || "Something went wrong");
  }
}

export async function resetPassword(req, res) {
  try {
    const { token, password } = req.validated.body;

    const tokenHash = sha256(String(token));

    const record = await Token.findOne({
      type: "PASSWORD_RESET",
      tokenHash,
    });

    if (!record) {
      return sendResponse(res, 400, "error", null, "Invalid reset token");
    }

    if (record.usedAt) {
      return sendResponse(res, 400, "error", null, "Reset token already used");
    }

    if (record.expiresAt.getTime() < Date.now()) {
      return sendResponse(res, 400, "error", null, "Reset token expired");
    }

    let user = await Admin.findById(record.userId);
    if (!user) user = await Subuser.findById(record.userId);

    if (!user) {
      return sendResponse(res, 404, "error", null, "User not found");
    }

    user.passwordHash = await hashPassword(password);
    await user.save();

    const usedAt = new Date();

    record.usedAt = usedAt;
    await record.save();

    await Token.updateMany(
      {
        userId: user._id,
        type: "PASSWORD_RESET",
        usedAt: null,
        _id: { $ne: record._id },
      },
      { $set: { usedAt } }
    );

    return sendResponse(res, 200, "success", null, "Password reset successful");
  } catch (err) {
    return sendResponse(res, 500, "error", null, err.message || "Something went wrong");
  }
}