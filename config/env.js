import { config } from "dotenv";
config({ path: `.env.${process.env.NODE_ENV || "development"}.local` });
export const {
  PORT,
  DB_URI,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  MINIO_ACCESS_KEY,
  MINIO_SECRET_KEY,
  MINIO_ENDPOINT,
  MINIO_PORT,
  OPENROUTER_API_KEY,
} = process.env;
