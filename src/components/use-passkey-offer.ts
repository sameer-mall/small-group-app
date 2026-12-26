import { useEffect, useState } from "react";
import {
  hasJustSignedIn,
  markOffered,
  platformPasskeyAvailable,
  takeJustSignedIn,
  wasOffered,
} from "@/lib/passkey-device";

export function usePasskeyOffer({ hasPasskey, whatsNewShowing }: { hasPasskey: boolean; whatsNewShowing: boolean }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!hasJustSignedIn()) return;
    if (hasPasskey || whatsNewShowing || wasOffered()) {
      takeJustSignedIn();
      return;
    }
    let cancelled = false;
    void platformPasskeyAvailable().then((available) => {
      if (cancelled) return;
      takeJustSignedIn();
      if (!available) return;
      markOffered();
      setOpen(true);
    });
    return () => {
      cancelled = true;
    };
  }, [hasPasskey, whatsNewShowing]);

  return { open, setOpen };
}
