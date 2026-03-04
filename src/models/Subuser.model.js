import mongoose from "mongoose";

const subuserSchema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true, index: true },

    email: { type: String, required: true, trim: true, lowercase: true, index: true },
    passwordHash: { type: String, required: true },
    name: { type: String, trim: true, default: "" },

    status: {
      type: String,
      enum: ["PENDING_VERIFY", "ACTIVE", "DELETED", "SUSPENDED"],
      default: "PENDING_VERIFY",
      index: true,
    },

    deletedAt: { type: Date, default: null, index: true },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Subuser || mongoose.model("Subuser", subuserSchema);