export type SaveStatus = "idle" | "saving" | "saved" | "error";

export interface Autosaver {
  schedule(value: string): void;
  flush(): Promise<void>;
  hasUnsaved(): boolean;
}

export function createAutosaver(options: {
  save: (value: string) => Promise<void>;
  delayMs: number;
  onStatus: (status: SaveStatus) => void;
}): Autosaver {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: string | null = null;
  let inFlight: Promise<void> | null = null;

  function run(): Promise<void> {
    if (pending === null) return Promise.resolve();
    const value = pending;
    pending = null;
    options.onStatus("saving");
    inFlight = options.save(value).then(
      () => {
        inFlight = null;
        if (pending !== null) return run();
        options.onStatus("saved");
      },
      () => {
        inFlight = null;
        pending ??= value;
        options.onStatus("error");
      },
    );
    return inFlight;
  }

  function flush(): Promise<void> {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    return inFlight ?? run();
  }

  function schedule(value: string) {
    pending = value;
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      void flush();
    }, options.delayMs);
  }

  return {
    schedule,
    flush,
    hasUnsaved: () => pending !== null || inFlight !== null,
  };
}
