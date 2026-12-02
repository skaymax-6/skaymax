import "dotenv/config";
import { Worker } from "bullmq";
import { QUEUE_NAMES, type NotificationJobPayload } from "../src/server/queue";
import { getRedis } from "../src/server/redis";
import { getSmsProvider } from "../src/server/services/sms";
import { formatBdtBn } from "../src/lib/money";

export function startNotificationWorker() {
  const sms = getSmsProvider();
  const worker = new Worker<NotificationJobPayload>(
    QUEUE_NAMES.notifications,
    async (job) => {
      const data = job.data;
      if (data.type === "order_confirmation_sms") {
        await sms.send({
          to: data.phone,
          body: `SkayMax: প্রিয় ${data.customerName}, আপনার অর্ডার #${data.orderNo} (${formatBdtBn(data.total)}, COD) গ্রহণ করা হয়েছে।`,
        });
      } else if (data.type === "otp_sms") {
        await sms.send({
          to: data.phone,
          body: `SkayMax লগইন কোড: ${data.code} (৫ মিনিটের মধ্যে ব্যবহার করুন)।`,
        });
      } else if (data.type === "admin_new_order_alert") {
        console.info(
          `[Worker:admin-alert] order=#${data.orderNo} total=${data.total} district=${data.district}`
        );
      }
    },
    {
      connection: getRedis(),
      concurrency: 5,
    }
  );

  worker.on("failed", (job, err) => {
    console.error(`[Worker] Job ${job?.id} (${job?.name}) failed:`, err);
  });

  return worker;
}

if (require.main === module) {
  const worker = startNotificationWorker();
  console.info("[Worker] SkayMax BullMQ worker listening on", QUEUE_NAMES.notifications);

  const shutdown = async () => {
    await worker.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
