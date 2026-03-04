import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true, unique: true, index: true },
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

export default mongoose.models.Admin || mongoose.model("Admin", adminSchema);