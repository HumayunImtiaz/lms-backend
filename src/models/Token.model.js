import mongoose from "mongoose";

const { Schema } = mongoose;

const TokenSchema = new Schema(
  {
   userId: { 
      type: Schema.Types.ObjectId, 
      required: true, 
      index: true 
  },

   type: {
  type: String,
  enum: ["EMAIL_VERIFY", "PASSWORD_RESET"],
  required: true,
  index: true,
},

    tokenHash: { 
      type: String, 
      required: true, 
      unique: true, 
      index: true 
    },

    // index: true removed (duplicate tha)
    expiresAt: { 
      type: Date, 
      required: true 
    },

    usedAt: { 
      type: Date, 
      default: null 
    },
  },
  { timestamps: true }
);

// ✅ Only TTL index (Mongo auto delete after expiresAt)
TokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("Token", TokenSchema);