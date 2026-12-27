import { useEffect, useState, useTransition } from "react";
import { subscribeAction, unsubscribeAction } from "@/app/(app)/settings/actions";
import { cardState, pushSupported, urlBase64ToUint8Array } from "@/lib/notifications-state";
import type { CardState } from "@/lib/notifications-state";

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function withUserAgent(subscription: PushSubscription) {
  return { ...subscription.toJSON(), userAgent: navigator.userAgent.slice(0, 512) };
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

async function readState(): Promise<CardState> {
  if (!pushSupported()) return cardState({ supported: false, permission: "default", subscribed: false });
  const subscription = await currentSubscription();
  if (subscription) void subscribeAction(withUserAgent(subscription)).catch(() => undefined);
  return cardState({ supported: true, permission: Notification.permission, subscribed: subscription !== null });
}

async function turnOff(): Promise<CardState> {
  const subscription = await currentSubscription();
  if (subscription) {
    const { endpoint } = subscription;
    await subscription.unsubscribe();
    await unsubscribeAction(endpoint);
  }
  return "off";
}

export async function stopNotifyingThisDevice(): Promise<void> {
  if (!pushSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (subscription) await unsubscribeAction(subscription.endpoint);
}

async function subscribe(publicKey: string): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.ready;
  try {
    return await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  } catch {
    return null;
  }
}

async function turnOn(publicKey: string): Promise<{ state: CardState; error: string | null }> {
  const subscription = await subscribe(publicKey);
  if (!subscription) {
    const state = cardState({ supported: true, permission: Notification.permission, subscribed: false });
    return { state, error: null };
  }
  const { error } = await subscribeAction(withUserAgent(subscription));
  if (error) {
    await subscription.unsubscribe();
    return { state: "off", error };
  }
  return { state: "on", error: null };
}

export function usePushNotifications() {
  const [state, setState] = useState<CardState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    void readState().then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function toggle() {
    setError(null);
    startTransition(async () => {
      if (state === "on") {
        setState(await turnOff());
        return;
      }
      if (!PUBLIC_KEY) {
        setError("Notifications aren't set up on this server yet.");
        return;
      }
      const next = await turnOn(PUBLIC_KEY);
      setError(next.error);
      setState(next.state);
    });
  }

  return { state, error, pending, toggle };
}
