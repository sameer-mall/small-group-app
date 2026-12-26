"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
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
      <DialogContent className="fixed top-auto right-0 bottom-0 left-0 w-full max-w-full translate-x-0 translate-y-0 rounded-t-sheet rounded-b-none bg-surface-subtle pb-[max(2.5rem,env(safe-area-inset-bottom))] duration-150 data-closed:slide-out-to-bottom data-open:slide-in-from-bottom sm:max-w-full">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="bg-surface-tint text-accent-strong mt-2 flex size-16 items-center justify-center rounded-full">
            <PasskeyIcon kind={method.kind} className="size-8" strokeWidth={1.75} />
          </div>
          <div className="flex flex-col gap-2">
            <DialogTitle className="font-serif text-xl font-semibold">{copy.offerTitle}</DialogTitle>
            <DialogDescription className="text-muted-foreground text-base">{copy.offerBody}</DialogDescription>
          </div>
          <div className="mt-2 flex w-full flex-col gap-2">
            {notice ? (
              <Button size="block" onClick={() => setOpen(false)}>
                Done
              </Button>
            ) : (
              <>
                <Button size="block" onClick={turnOnAndClose} disabled={pending}>
                  {copy.turnOn}
                </Button>
                <Button variant="outline" size="block" onClick={() => setOpen(false)} disabled={pending}>
                  Not now
                </Button>
              </>
            )}
          </div>
          {notice && <p className="text-sm">{notice}</p>}
          {error && <p className="text-destructive text-sm">{error}</p>}
          <p className="text-tertiary text-xs">You can change this any time in Settings.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
