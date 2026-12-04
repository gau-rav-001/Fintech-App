import { database, defineRailway, github, postgres, preserve, project, service } from "railway/iac";

const repository = "gau-rav-001/Fintech-App";
const publicOrigin = "https://smartfinance-production-7a5f2744.up.railway.app";
const build = { builder: "DOCKERFILE" } as const;
const deploy = { restartPolicyType: "ON_FAILURE", restartPolicyMaxRetries: 10 } as const;

export default defineRailway(() => {
  const db = postgres("Postgres", { region: "iad", volume: { sizeMB: 500 } });
  const cache = database("Redis", "redis", {
    image: "redis:8.2",
    defaultMountPath: "/data",
    region: "iad",
    volume: { sizeMB: 500 },
  });

  const backend = service("backend", {
    source: github(repository, { branch: "main", rootDirectory: "/backend" }),
    build,
    healthcheck: "/ready",
    healthcheckTimeout: 300,
    deploy,
    env: {
      NODE_ENV: "production",
      PORT: "5000",
      CLIENT_URL: publicOrigin,
      COOKIE_SECURE: "true",
      COOKIE_SAME_SITE: "lax",
      TRUST_PRIVATE_FRONTEND: "true",
      DATABASE_URL: db.env.DATABASE_URL,
      REDIS_URL: cache.env.REDIS_URL,
      JWT_SECRET: preserve(),
      EMAIL_MODE: "real",
      RESEND_API_KEY: preserve(),
      EMAIL_FROM: preserve(),
    },
  });

  const frontend = service("SmartFinance", {
    source: github(repository, { branch: "main", rootDirectory: "/" }),
    build,
    healthcheck: "/api/ready",
    healthcheckTimeout: 300,
    deploy,
    env: {
      PORT: "8080",
      BACKEND_HOST: backend.env.RAILWAY_PRIVATE_DOMAIN,
      BACKEND_PORT: backend.env.PORT,
      TRUST_RAILWAY_EDGE: "true",
    },
  });

  return project("SmartFinance", { resources: [frontend, backend, db, cache] });
});
