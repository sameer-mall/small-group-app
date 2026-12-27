"use client";

import { MessageCircle } from "lucide-react";
import { ListButton } from "@/components/list-card";
import { ReportProblemDialog } from "@/components/report-problem-dialog";
import { SettingsIcon } from "@/components/settings-icon";

export function ReportProblemRow() {
  return (
    <ReportProblemDialog
      trigger={(open) => (
        <ListButton title="Report a problem" leading={<SettingsIcon icon={MessageCircle} />} onClick={open} />
      )}
    />
  );
}
