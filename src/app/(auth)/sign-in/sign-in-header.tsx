import { WindowMark } from "./window-mark";

export function SignInHeader({ line }: { line: string }) {
  return (
    <div className="flex flex-col items-center gap-5 pt-[84px] text-center">
      <WindowMark />
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-4xl leading-[1.1] font-semibold tracking-[-0.03em]">Small Group</h1>
        <p className="text-muted-foreground text-detail leading-[1.4]">{line}</p>
      </div>
    </div>
  );
}
