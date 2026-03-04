import dotenv from "dotenv";

dotenv.config();

function requireEnv(key) {
  const val = process.env[key];
  if (!val) throw new Error(`Missing environment variable: ${key}`);
  return val;
}

const env = {
  PORT: process.env.PORT || "5000",
  MONGO_URI: requireEnv("MONGO_URI"),
  JWT_SECRET: requireEnv("JWT_SECRET"),
  APP_URL: process.env.APP_URL || "http://localhost:3000",
};

export default env;
