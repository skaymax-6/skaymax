import { z } from "zod";

const optionalInt = z.preprocess((val) => {
  if (val === undefined || val === null || val === "") return undefined;
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
}, z.number().int().nonnegative().optional());

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  REDIS_URL: z.string().min(1, "REDIS_URL is required"),
  AUTH_SECRET: z.string().min(16, "AUTH_SECRET must be at least 16 characters"),
  SITE_URL: z.string().url().default("http://localhost:3000"),
  ENABLE_PHONE_OTP: z
    .enum(["true", "false"])
    .optional()
    .default("false")
    .transform((v) => v === "true"),
  SMS_PROVIDER: z.enum(["console", "custom"]).default("console"),
  SMS_API_KEY: z.string().optional().default(""),
  SMS_API_URL: z.string().optional().default(""),
  SMS_SENDER: z.string().optional().default("SkayMax"),
  STORAGE_ACCESS_KEY: z.string().optional().default(""),
  STORAGE_SECRET_KEY: z.string().optional().default(""),
  SENTRY_DSN: z.string().optional().default(""),
  DELIVERY_FEE_DHAKA: optionalInt,
  DELIVERY_FEE_OUTSIDE: optionalInt,
  SEED_DEFAULT_STOCK: optionalInt,
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetEnvCacheForTests() {
  cachedEnv = null;
}
