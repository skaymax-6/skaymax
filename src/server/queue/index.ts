import { Queue } from "bullmq";
import { getRedis, getRedisKeyPrefix } from "@/server/redis";

export const QUEUE_NAMES = {
  notifications: "skaymax-notifications",
} as const;

export type NotificationJobPayload =
  | {
      type: "order_confirmation_sms";
      orderId: string;
      orderNo: number;
      phone: string;
      customerName: string;
      total: number;
    }
  | {
      type: "admin_new_order_alert";
      orderId: string;
      orderNo: number;
      total: number;
      district: string;
    }
  | {
      type: "otp_sms";
      phone: string;
      code: string;
    }
  | {
      type: "stock_restocked_sms";
      phone: string;
      productNameBn: string;
      slug: string;
      size: string;
    }
  | {
      type: "meta_capi_purchase";
      orderId: string;
      orderNo: number;
      phone: string;
      total: number;
    };

let notificationQueue: Queue<NotificationJobPayload> | null = null;

export function getNotificationQueue(): Queue<NotificationJobPayload> {
  if (!notificationQueue) {
    notificationQueue = new Queue<NotificationJobPayload>(QUEUE_NAMES.notifications, {
      connection: getRedis(),
      prefix: `${getRedisKeyPrefix()}:bull`,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 2000,
        },
        removeOnComplete: 500,
        removeOnFail: 1000,
      },
    });
  }
  return notificationQueue;
}
