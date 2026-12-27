"use client";

import { Button } from "@/components/ui/button";
import { ReportProblemDialog } from "@/components/report-problem-dialog";
import { useCapturedError } from "@/components/use-captured-error";

export function ErrorScreen({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const { reference, getEventId } = useCapturedError(error);

  return (
    <main className="flex min-h-[70dvh] flex-col items-center justify-center p-5">
      <div className="bg-card rounded-card shadow-card flex w-full max-w-sm flex-col gap-4 p-6 text-center">
        <div className="flex flex-col gap-2">
          <h1 className="font-serif text-xl font-semibold">Something went wrong</h1>
          <p className="text-muted-foreground text-sm">
            If it keeps happening, report it so we can fix it.
          </p>
        </div>
        <p className="text-muted-foreground text-xs">
          Reference{" "}
          <span className="text-strong font-semibold tracking-[0.2em] tabular-nums">{reference}</span>
        </p>
        <Button type="button" onClick={() => retry()}>
          Try again
        </Button>
        <ReportProblemDialog
          getAssociatedEventId={getEventId}
          trigger={(open) => (
            <Button type="button" variant="quiet" onClick={open}>
              Report this problem
            </Button>
          )}
        />
      </div>
    </main>
  );
}
