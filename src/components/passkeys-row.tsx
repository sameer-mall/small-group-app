"use client";

import { useActionState, useState } from "react";
import { KeyRound } from "lucide-react";
import { BottomSheet } from "@/components/bottom-sheet";
import { ListButton } from "@/components/list-card";
import { orUnreachable } from "@/components/or-unreachable";
import { PasskeyIcon } from "@/components/passkey-icon";
import { SettingsIcon } from "@/components/settings-icon";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useClientValue } from "@/components/use-client-value";
import { useTurnOnPasskey } from "@/components/use-turn-on-passkey";
import { removePasskeyAction } from "@/app/(app)/settings/actions";
import type { ActionState } from "@/app/(app)/group/actions";
import { kindForDeviceName, passkeyCopy, passkeySupported } from "@/lib/passkey-device";
import type { PasskeyKind, PasskeyMethod } from "@/lib/passkey-device";
import { formatMeetingDate } from "@/lib/utils";

interface SavedPasskey {
  id: string;
  name: string | null;
  createdAt: string | null;
}

interface PasskeysProps {
  method: PasskeyMethod;
  thisDeviceId: string | null;
  passkeys: SavedPasskey[];
}

const initialState: ActionState = { error: null, success: false };

function SavedPasskeyItem({ passkey, label, kind }: { passkey: SavedPasskey; label: string; kind: PasskeyKind }) {
  const [state, formAction, pending] = useActionState(orUnreachable(removePasskeyAction), initialState);
  return (
    <li className="flex flex-col gap-1 py-3 first:pt-0">
      <div className="flex items-center gap-3">
        <PasskeyIcon kind={kind} strokeWidth={1.8} className="text-muted-foreground size-[21px] shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-base leading-[1.3] font-medium break-words">{label}</p>
          {passkey.createdAt && (
            <p className="text-muted-foreground text-sm leading-[1.35]">
              Added {formatMeetingDate(passkey.createdAt.slice(0, 10), { month: "short", day: "numeric" })}
            </p>
          )}
        </div>
        <form action={formAction}>
          <input type="hidden" name="id" value={passkey.id} />
          <Button type="submit" variant="danger" size="small" disabled={pending} aria-label={`Remove ${label}`}>
            Remove
          </Button>
        </form>
      </div>
      {state.error && <p className="text-destructive text-sm">{state.error}</p>}
    </li>
  );
}

function PasskeyControls({ method, thisDeviceId, passkeys }: PasskeysProps) {
  const copy = passkeyCopy(method);
  const { turnOn, pending, error, notice } = useTurnOnPasskey(method);
  const hasThisDevice = passkeys.some((p) => p.id === thisDeviceId);

  return (
    <>
      {passkeys.length === 0 ? (
        <p className="text-muted-foreground text-detail leading-[1.45]">{copy.explainer}</p>
      ) : (
        <div className="flex flex-col gap-2">
          <ul className="divide-divider flex flex-col divide-y">
            {passkeys.map((p) => (
              <SavedPasskeyItem
                key={p.id}
                passkey={p}
                label={p.id === thisDeviceId ? method.thisDevice : (p.name ?? "Passkey")}
                kind={p.id === thisDeviceId ? method.kind : kindForDeviceName(p.name)}
              />
            ))}
          </ul>
          <p className="text-muted-foreground text-sm">
            Removing one stops it working right away. You can still sign in with an email code.
          </p>
        </div>
      )}
      {!hasThisDevice && !notice && (
        <Button type="button" onClick={turnOn} disabled={pending}>
          {passkeys.length === 0 ? copy.turnOn : copy.turnOnHere}
        </Button>
      )}
      {notice && <p className="text-detail">{notice}</p>}
      {error && <p className="text-destructive text-sm">{error}</p>}
    </>
  );
}

export function PasskeysRow(props: PasskeysProps) {
  const { method, passkeys } = props;
  const [open, setOpen] = useState(false);
  const supported = useClientValue(passkeySupported, true);

  return (
    <>
      <ListButton
        title="Passkey sign-in"
        leading={<SettingsIcon icon={KeyRound} />}
        trailing={
          <span className="text-muted-foreground text-detail shrink-0">
            {supported && passkeys.length > 0 ? "On" : "Off"}
          </span>
        }
        onClick={() => setOpen(true)}
      />
      <Dialog open={open} onOpenChange={setOpen}>
        <BottomSheet title={passkeyCopy(method).cardTitle} focusSheet>
          {supported ? (
            <PasskeyControls key={passkeys.map((p) => p.id).join(",")} {...props} />
          ) : (
            <p className="text-muted-foreground text-detail">Not available in this browser.</p>
          )}
        </BottomSheet>
      </Dialog>
    </>
  );
}
