// What a screen shows while its data is on the way: on a cold launch, the
// seconds a server function takes to start and the database to wake. The
// (app) layout puts it under the Back bar and above the tab bar, which are
// already on screen by then. Shaped like the home screen, where the installed
// app opens: a title, then cards.
export function AppSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-6 p-6">
      <div className="bg-muted h-9 w-48 rounded-lg motion-safe:animate-pulse" />
      {[0, 1, 2].map((card) => (
        <div key={card} className="bg-muted h-24 rounded-2xl motion-safe:animate-pulse" />
      ))}
    </div>
  );
}
