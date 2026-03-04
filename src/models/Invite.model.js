import mongoose from "mongoose";

const { Schema } = mongoose;

const InviteSchema = new Schema(
  {
    adminId: { type: Schema.Types.ObjectId, ref: "Admin", required: true, index: true },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    inviteType: {
      type: String,
      enum: ["INTERNAL", "EXTERNAL"],
      required: true,
      index: true,
    },

    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "CANCELLED", "EXPIRED"],
      default: "PENDING",
      index: true,
    },

    tokenHash: { type: String, required: true, unique: true, index: true },

    expiresAt: { type: Date, required: true, index: true },
    usedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },

    subuserId: { type: Schema.Types.ObjectId, ref: "Subuser", default: null, index: true },
  },
  { timestamps: true }
);

// Optional TTL for invites too
InviteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Useful to query invites by admin+email quickly
InviteSchema.index({ adminId: 1, email: 1 });

export default mongoose.model("Invite", InviteSchema);
