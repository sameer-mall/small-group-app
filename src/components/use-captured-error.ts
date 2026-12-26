import { useEffect, useRef, useState } from "react";
import * as Sentry from "@sentry/nextjs";
import { makeReference } from "@/lib/problem-report";

export function useCapturedError(error: Error & { digest?: string }) {
  const [reference] = useState(makeReference);
  const eventId = useRef<string | undefined>(undefined);

  useEffect(() => {
    eventId.current = Sentry.captureException(
      error,
      error.digest
        ? {
            tags: { ref: reference, digest: error.digest },
            fingerprint: ["error-screen", "server-error"],
          }
        : { tags: { ref: reference } },
    );
  }, [error, reference]);

  return { reference, getEventId: () => eventId.current };
}
