import { useEffect, useState } from "react";
import { createAutosaver } from "@/lib/autosave";
import type { SaveStatus } from "@/lib/autosave";

export function useAutosavedNote({
  initialBody,
  save,
}: {
  initialBody: string;
  save: (body: string) => Promise<{ saved: boolean }>;
}) {
  const [body, setBody] = useState(initialBody);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [focused, setFocused] = useState(false);
  const [saver] = useState(() =>
    createAutosaver({
      delayMs: 1000,
      onStatus: setStatus,
      save: async (value) => {
        const { saved } = await save(value);
        if (!saved) throw new Error("not saved");
      },
    }),
  );

  const [seenInitial, setSeenInitial] = useState(initialBody);
  if (initialBody !== seenInitial) {
    setSeenInitial(initialBody);
    if (!focused && !saver.hasUnsaved()) setBody(initialBody);
  }

  useEffect(() => {
    const flush = () => void saver.flush();
    document.addEventListener("visibilitychange", flush);
    window.addEventListener("online", flush);
    return () => {
      document.removeEventListener("visibilitychange", flush);
      window.removeEventListener("online", flush);
      flush();
    };
  }, [saver]);

  return {
    body,
    status,
    onChange: (value: string) => {
      setBody(value);
      saver.schedule(value);
    },
    onFocus: () => setFocused(true),
    onBlur: () => {
      setFocused(false);
      void saver.flush();
    },
  };
}
