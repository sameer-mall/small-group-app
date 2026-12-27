export function StudyNameField({ defaultValue }: { defaultValue?: string }) {
  return (
    <label className="flex flex-col gap-[7px]">
      <span className="text-sm font-semibold">Name</span>
      <input
        name="title"
        aria-label="Study name"
        placeholder="The Bible Project"
        defaultValue={defaultValue}
        required
        maxLength={120}
        enterKeyHint="done"
        className="bg-card border-border focus:border-primary rounded-input h-[50px] w-full border-[1.5px] px-4 text-base outline-none"
      />
    </label>
  );
}
