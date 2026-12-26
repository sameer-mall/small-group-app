export type PasskeyKind = "face-id" | "fingerprint" | "passkey";

export interface PasskeyMethod {
  kind: PasskeyKind;
  deviceName: string;
  thisDevice: string;
  device: "phone" | "tablet" | "device";
}

export function passkeyMethod(userAgent: string): PasskeyMethod {
  if (userAgent.includes("iPhone")) {
    return { kind: "face-id", deviceName: "iPhone", thisDevice: "This iPhone", device: "phone" };
  }
  if (userAgent.includes("Android")) {
    return userAgent.includes("Mobile")
      ? { kind: "fingerprint", deviceName: "Android phone", thisDevice: "This phone", device: "phone" }
      : { kind: "fingerprint", deviceName: "Android tablet", thisDevice: "This tablet", device: "tablet" };
  }
  if (userAgent.includes("Macintosh")) {
    return { kind: "passkey", deviceName: "Mac", thisDevice: "This Mac", device: "device" };
  }
  return { kind: "passkey", deviceName: "Computer", thisDevice: "This computer", device: "device" };
}

export function kindForDeviceName(name: string | null): PasskeyKind {
  if (name === "iPhone") return "face-id";
  if (name?.startsWith("Android")) return "fingerprint";
  return "passkey";
}

const NAMES: Record<
  PasskeyKind,
  { title: string; feature: string; with: string; explainer: string; unlocks: (device: string) => string }
> = {
  "face-id": {
    title: "Face ID",
    feature: "Face ID",
    with: "Face ID",
    explainer: "Sign in with a glance instead of waiting for an email code.",
    unlocks: () => "Your face unlocks Small Group on this phone.",
  },
  fingerprint: {
    title: "Fingerprint sign-in",
    feature: "fingerprint sign-in",
    with: "fingerprint",
    explainer: "Sign in with your fingerprint instead of waiting for an email code.",
    unlocks: (device) => `Your fingerprint unlocks Small Group on this ${device}.`,
  },
  passkey: {
    title: "Passkey sign-in",
    feature: "passkey sign-in",
    with: "a passkey",
    explainer: "Sign in with your device's screen lock instead of waiting for an email code.",
    unlocks: () => "Your device's screen lock signs you in.",
  },
};

export function passkeyCopy(method: PasskeyMethod) {
  const n = NAMES[method.kind];
  const turnOn = `Turn on ${n.feature}`;
  return {
    signInButton: `Sign in with ${n.with}`,
    signInFailed: `Couldn't sign in with ${n.with}. Try again, or use email instead.`,
    cardTitle: method.kind === "passkey" ? "Passkeys" : n.title,
    explainer: n.explainer,
    turnOn,
    turnOnHere: `${turnOn} for this ${method.device}`,
    turnOnFailed: `Couldn't turn on ${n.feature}. Try again from Settings.`,
    offerTitle: `Sign in with ${method.kind === "fingerprint" ? "your fingerprint" : n.with} next time?`,
    offerBody: `Skip the email code. ${n.unlocks(method.device)}`,
    removedNotice: `${n.title} was turned off for this ${method.device}. Sign in with an email code, then you can turn it back on in Settings.`,
    alreadyOn: `${n.title} is already on for this ${method.device}. Use it the next time you sign in.`,
  };
}

export function passkeyErrorKind(
  error: { code?: string; message?: string } | null | undefined,
): "cancelled" | "removed" | "already" | "other" {
  if (!error) return "other";
  if (error.code === "PASSKEY_NOT_FOUND") return "removed";
  if (error.code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED") return "already";
  if (
    error.code === "AUTH_CANCELLED" ||
    error.code === "ERROR_CEREMONY_ABORTED" ||
    error.code === "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY" ||
    /NotAllowedError|AbortError|not allowed/i.test(error.message ?? "")
  ) {
    return "cancelled";
  }
  return "other";
}

export function passkeySupported(): boolean {
  return typeof window !== "undefined" && typeof window.PublicKeyCredential === "function";
}

export async function platformPasskeyAvailable(): Promise<boolean> {
  try {
    return passkeySupported() && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch {
    return false;
  }
}

export async function conditionalMediationAvailable(): Promise<boolean> {
  try {
    return passkeySupported() && (await PublicKeyCredential.isConditionalMediationAvailable());
  } catch {
    return false;
  }
}

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const OFFERED = "sg:passkey-offered";
const JUST_SIGNED_IN = "sg:just-signed-in";

function safely(get: () => Storage): Store | undefined {
  try {
    return get();
  } catch {
    return undefined;
  }
}

const local = () => safely(() => window.localStorage);
const session = () => safely(() => window.sessionStorage);

export function wasOffered(store = local()): boolean {
  if (!store) return true;
  try {
    return store.getItem(OFFERED) === "1";
  } catch {
    return true;
  }
}

export function markOffered(store = local()) {
  try {
    store?.setItem(OFFERED, "1");
  } catch {}
}

export function noteJustSignedIn(store = session()) {
  try {
    store?.setItem(JUST_SIGNED_IN, "1");
  } catch {}
}

export function hasJustSignedIn(store = session()): boolean {
  try {
    return store?.getItem(JUST_SIGNED_IN) === "1";
  } catch {
    return false;
  }
}

export function takeJustSignedIn(store = session()): boolean {
  const had = hasJustSignedIn(store);
  try {
    store?.removeItem(JUST_SIGNED_IN);
  } catch {}
  return had;
}
