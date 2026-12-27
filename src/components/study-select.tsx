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
    <div className="flex flex-col gap-[7px]">
      <label htmlFor={id} className="text-sm font-semibold">
        Study
      </label>
      <span className="relative">
        <select
          id={id}
          name="studyId"
          defaultValue={defaultStudyId ?? ""}
          className="bg-card border-border focus:border-primary rounded-input h-[50px] w-full appearance-none truncate border-[1.5px] pr-11 pl-4 text-base outline-none"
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
