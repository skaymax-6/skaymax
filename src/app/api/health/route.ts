import { connection, NextResponse } from "next/server";
import { getPool } from "@/server/db";
import { getRedis } from "@/server/redis";

export async function GET() {
  await connection();

  const checks: {
    postgres: "ok" | "error";
    redis: "ok" | "error";
  } = {
    postgres: "error",
    redis: "error",
  };

  try {
    await getPool().query("SELECT 1");
    checks.postgres = "ok";
  } catch (err) {
    console.error("[Health] Postgres check failed:", err);
  }

  try {
    const redis = getRedis();
    const pong = await redis.ping();
    if (pong === "PONG") {
      checks.redis = "ok";
    }
  } catch (err) {
    console.error("[Health] Redis check failed:", err);
  }

  const healthy = checks.postgres === "ok" && checks.redis === "ok";
  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      checks,
      timestamp: new Date().toISOString(),
    },
    { status: healthy ? 200 : 503 }
  );
}
