const path = require('path');
const dotenv = require('dotenv');
const { z } = require('zod');

// Load server/.env first, then fallback to root .env if present
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CORS_ORIGIN: z.string().default('*'),
  FIREBASE_SERVICE_ACCOUNT_PATH: z.string().optional().default(''),
  FIREBASE_SERVICE_ACCOUNT_JSON: z.string().optional().default(''),
  FIREBASE_PROJECT_ID: z.string().optional().default(''),
  REQUIRE_AUTH: z
    .string()
    .optional()
    .default('false')
    .transform((val) => val.toLowerCase() === 'true'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;

const corsOrigins =
  raw.CORS_ORIGIN === '*'
    ? '*'
    : raw.CORS_ORIGIN.split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);

module.exports = {
  nodeEnv: raw.NODE_ENV,
  isProd: raw.NODE_ENV === 'production',
  isTest: raw.NODE_ENV === 'test',
  port: raw.PORT,
  corsOrigins,
  firebase: {
    serviceAccountPath: raw.FIREBASE_SERVICE_ACCOUNT_PATH,
    serviceAccountJson: raw.FIREBASE_SERVICE_ACCOUNT_JSON,
    projectId: raw.FIREBASE_PROJECT_ID,
  },
  requireAuth: raw.REQUIRE_AUTH,
};
