import mongoose from "mongoose";
import env from "./env.js";

export default async function connectDB() {
  try {
    mongoose.set("strictQuery", true);

    await mongoose.connect(env.MONGO_URI, {
      autoIndex: true,
    });

    console.log("MongoDB connected");

  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1); 
  }
}