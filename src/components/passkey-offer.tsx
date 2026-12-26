"use client";

import { BottomSheet, SheetActions } from "@/components/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { PasskeyIcon } from "@/components/passkey-icon";
import { usePasskeyOffer } from "@/components/use-passkey-offer";
import { useTurnOnPasskey } from "@/components/use-turn-on-passkey";
import { passkeyCopy } from "@/lib/passkey-device";
import type { PasskeyMethod } from "@/lib/passkey-device";

export function PasskeyOffer({
  method,
  hasPasskey,
  whatsNewShowing,
}: {
  method: PasskeyMethod;
  hasPasskey: boolean;
  whatsNewShowing: boolean;
}) {
  const copy = passkeyCopy(method);
  const { open, setOpen } = usePasskeyOffer({ hasPasskey, whatsNewShowing });
  const { turnOn, pending, error, notice } = useTurnOnPasskey(method);

  async function turnOnAndClose() {
    const result = await turnOn();
    if (result === "added" || result === "cancelled") setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <BottomSheet title={copy.offerTitle} description={copy.offerBody}>
        {notice && <p className="text-detail">{notice}</p>}
        {error && <p className="text-destructive text-sm">{error}</p>}
        <SheetActions>
          {notice ? (
            <Button onClick={() => setOpen(false)}>Done</Button>
          ) : (
            <>
              <Button onClick={turnOnAndClose} disabled={pending}>
                <PasskeyIcon kind={method.kind} className="size-5" />
                {copy.turnOn}
              </Button>
              <Button variant="quiet" onClick={() => setOpen(false)} disabled={pending}>
                Not now
              </Button>
            </>
          )}
        </SheetActions>
        <p className="text-muted-foreground text-center text-sm">You can change this any time in Settings.</p>
      </BottomSheet>
    </Dialog>
  );
}
