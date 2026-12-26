"use client";

import { useState } from "react";
import { BottomSheet, SheetActions } from "@/components/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { sendProblemReport, startProblemReport } from "@/lib/problem-report";

const MAX_REPORT_LENGTH = 2000;

export function ReportProblemDialog({
  label,
  getAssociatedEventId,
}: {
  label: string;
  getAssociatedEventId?: () => string | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      startProblemReport();
    } else {
      setMessage("");
      setSent(false);
    }
  }

  function submit(event: React.SubmitEvent) {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) return;
    sendProblemReport(trimmed, getAssociatedEventId?.());
    setSent(true);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button type="button" variant="quiet" />}>{label}</DialogTrigger>
      {sent ? (
        <BottomSheet title="Thanks for letting us know" description="Your report was sent.">
          <DialogClose render={<Button type="button" />}>Done</DialogClose>
        </BottomSheet>
      ) : (
        <BottomSheet
          title="Report a problem"
          description="Tell us what you were trying to do and what went wrong. Your report also includes a recording of your screen, starting a minute before you opened this, with all text hidden."
        >
          <form onSubmit={submit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="problem-report" className="text-strong text-sm font-medium">
                What happened?
              </label>
              <textarea
                id="problem-report"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={MAX_REPORT_LENGTH}
                rows={4}
                className="bg-card border-border focus:border-primary rounded-input w-full resize-none border-[1.5px] px-4 py-3 text-[16px] leading-[1.5] outline-none"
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
  );
}
