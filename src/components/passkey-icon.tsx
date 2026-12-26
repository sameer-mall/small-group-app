import type { ComponentType } from "react";
import { FingerprintPattern, KeyRound, ScanFace } from "lucide-react";
import type { LucideProps } from "lucide-react";
import type { PasskeyKind } from "@/lib/passkey-device";

const ICONS: Record<PasskeyKind, ComponentType<LucideProps>> = {
  "face-id": ScanFace,
  fingerprint: FingerprintPattern,
  passkey: KeyRound,
};

export function PasskeyIcon({ kind, ...props }: { kind: PasskeyKind } & LucideProps) {
  const Icon = ICONS[kind];
  return <Icon aria-hidden {...props} />;
}
