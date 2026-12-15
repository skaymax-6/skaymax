import { connection } from "next/server";
import { getAnalyticsSettings } from "@/features/analytics/queries";
import { AnalyticsScripts } from "./AnalyticsScripts";

/** Dynamic analytics IDs — must sit inside <Suspense> under cacheComponents. */
export async function AnalyticsScriptsLoader() {
  await connection();
  const analytics = await getAnalyticsSettings();
  return <AnalyticsScripts config={analytics} />;
}
