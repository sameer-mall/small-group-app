import { useEffect, useState } from "react";

const RESULT_MS = 2000;

const LABELS = { idle: "Copy", copied: "Copied", failed: "Couldn't copy" };

export function useCopyText(text: string) {
  const [result, setResult] = useState<keyof typeof LABELS>("idle");

  useEffect(() => {
    if (result === "idle") return;
    const timer = setTimeout(() => setResult("idle"), RESULT_MS);
    return () => clearTimeout(timer);
  }, [result]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  }

  return { label: LABELS[result], copy };
}
