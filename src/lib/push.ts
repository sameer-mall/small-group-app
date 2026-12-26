import { and, eq, inArray } from "drizzle-orm";
import webpush from "web-push";
import { z } from "zod";
import { db } from "@/db/client";
import { pushSubscriptions } from "@/db/schema";
import { env } from "@/lib/env";
import { isRecord } from "@/lib/is-record";
import { logPushRejected } from "@/lib/monitoring";

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag?: string;
}

export const pushSubscriptionInput = z.object({
  endpoint: z.url({ protocol: /^https$/, error: "That subscription doesn't look right." }),
  keys: z.object({
    p256dh: z.string().min(1, "That subscription doesn't look right."),
    auth: z.string().min(1, "That subscription doesn't look right."),
  }),
  userAgent: z.string().max(512).optional(),
});

export type PushSubscriptionInput = z.infer<typeof pushSubscriptionInput>;

export async function saveSubscription(userId: string, input: PushSubscriptionInput): Promise<void> {
  await db
    .insert(pushSubscriptions)
    .values({
      userId,
      endpoint: input.endpoint,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      userAgent: input.userAgent ?? null,
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        userId,
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
        userAgent: input.userAgent ?? null,
        createdAt: new Date(),
      },
    });
}

export async function deleteSubscription(userId: string, endpoint: string): Promise<void> {
  await db
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)));
}

let vapidReady = false;
function prepareVapid(): boolean {
  if (vapidReady) return true;
  const { VAPID_SUBJECT, NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = env;
  if (!VAPID_SUBJECT || !NEXT_PUBLIC_VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) return false;
  webpush.setVapidDetails(VAPID_SUBJECT, NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  vapidReady = true;
  return true;
}

function statusCodeOf(err: unknown): number | null {
  return isRecord(err) && typeof err.statusCode === "number" ? err.statusCode : null;
}

export async function sendToUsers(
  userIds: string[],
  payload: PushPayload,
): Promise<{ attempted: number; failed: number }> {
  if (userIds.length === 0) return { attempted: 0, failed: 0 };
  const targets = await db
    .select({
      id: pushSubscriptions.id,
      endpoint: pushSubscriptions.endpoint,
      p256dh: pushSubscriptions.p256dh,
      auth: pushSubscriptions.auth,
    })
    .from(pushSubscriptions)
    .where(inArray(pushSubscriptions.userId, userIds));
  if (targets.length === 0) return { attempted: 0, failed: 0 };

  if (!prepareVapid()) {
    console.log(`\n[push] ${targets.length} notification(s) skipped: VAPID keys not configured\n`);
    return { attempted: 0, failed: 0 };
  }

  const body = JSON.stringify(payload);
  const results = await Promise.all(
    targets.map(async (target) => {
      try {
        await webpush.sendNotification(
          { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
          body,
        );
        return "sent" as const;
      } catch (err) {
        const status = statusCodeOf(err);
        if (status === 404 || status === 410) {
          await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, target.id));
          return "gone" as const;
        }
        logPushRejected(target.id, status ?? 0);
        return "failed" as const;
      }
    }),
  );
  return {
    attempted: results.length,
    failed: results.filter((r) => r === "failed").length,
  };
}
