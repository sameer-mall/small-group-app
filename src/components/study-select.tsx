import { useId } from "react";
import { ChevronDown } from "lucide-react";

export interface StudyOption {
  id: string;
  title: string;
}

export function StudySelect({
  studies,
  defaultStudyId,
}: {
  studies: StudyOption[];
  defaultStudyId: string | null;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-strong text-sm font-medium">
        Study
      </label>
      <span className="relative">
        <select
          id={id}
          name="studyId"
          defaultValue={defaultStudyId ?? ""}
          className="bg-card border-border focus:border-primary rounded-input min-h-tap w-full appearance-none truncate border-[1.5px] py-3.5 pr-11 pl-4 text-[16px] outline-none"
        >
          {studies.map((study) => (
            <option key={study.id} value={study.id}>
              {study.title}
            </option>
          ))}
          <option value="">No study (social, service night)</option>
        </select>
        <ChevronDown
          aria-hidden
          className="text-muted-foreground pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2"
        />
      </span>
    </div>
  );
}
