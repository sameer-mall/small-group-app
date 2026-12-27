"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { BottomSheet, SheetActions } from "@/components/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { sendProblemReport, startProblemReport } from "@/lib/problem-report";

const MAX_REPORT_LENGTH = 2000;

export function ReportProblemDialog({
  trigger,
  getAssociatedEventId,
}: {
  trigger: (open: () => void) => ReactNode;
  getAssociatedEventId?: () => string | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  function start() {
    startProblemReport();
    setOpen(true);
  }

  function close() {
    setOpen(false);
    setMessage("");
    setSent(false);
  }

  function submit(event: React.SubmitEvent) {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) return;
    sendProblemReport(trimmed, getAssociatedEventId?.());
    setSent(true);
  }

  return (
    <>
      {trigger(start)}
      <Dialog open={open} onOpenChange={(next) => !next && close()}>
        {sent ? (
          <BottomSheet title="Thanks for letting us know" description="Your report was sent.">
            <DialogClose render={<Button type="button" />}>Done</DialogClose>
          </BottomSheet>
        ) : (
          <BottomSheet
            title="Report a problem"
            description="Includes a screen recording, starting a minute ago, with all text hidden."
          >
            <form onSubmit={submit} className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="problem-report" className="text-strong text-sm font-semibold">
                  What happened?
                </label>
                <textarea
                  id="problem-report"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={MAX_REPORT_LENGTH}
                  rows={4}
                  className="bg-card border-border focus:border-primary rounded-input w-full resize-none border-[1.5px] px-4 py-3 text-base leading-[1.5] outline-none"
                />
              </div>
              <SheetActions>
                <Button type="submit" disabled={!message.trim()}>
                  Send report
                </Button>
                <DialogClose render={<Button type="button" variant="quiet" />}>Cancel</DialogClose>
              </SheetActions>
            </form>
          </BottomSheet>
        )}
      </Dialog>
    </>
  );
}
