"use client";

import { startTransition, useActionState, useOptimistic, useState } from "react";
import {
  deletePrayerRequestAction,
  joinPrayerWallAction,
  leavePrayerWallAction,
  postPrayerRequestAction,
} from "@/app/(app)/prayers/actions";
import type { ActionState } from "@/app/(app)/prayers/actions";
import type { PrayerWall as Wall, WallPerson } from "@/lib/prayers";
import { Button } from "@/components/ui/button";
import { AssignPrayersButton } from "@/components/assign-prayers-button";
import { orUnreachable } from "@/components/or-unreachable";
import { shortName } from "@/components/assign-prayers-copy";
import { PrayerBuckets } from "@/components/prayer-buckets";

const initialState: ActionState = { error: null, success: false };

type Stage = "not-in" | "writing" | "posted";

function stageOf(wall: Wall): Stage {
  if (wall.mine) return "posted";
  return wall.viewerJoined ? "writing" : "not-in";
}

function placeViewer(wall: Wall, stage: Stage, viewerId: string) {
  const isViewer = (m: WallPerson) => m.userId === viewerId;
  const isOther = (m: WallPerson) => !isViewer(m);
  const me = [...wall.writing, ...wall.notJoined].find(isViewer) ?? { userId: viewerId, name: "You" };
  const buckets = {
    writing: wall.writing.filter(isOther),
    notJoined: wall.notJoined.filter(isOther),
  };
  if (stage === "writing") buckets.writing.unshift(me);
  if (stage === "not-in") buckets.notJoined.unshift(me);

  const authors = wall.requests.map((r) => ({ userId: r.authorId, name: r.name }));
  const everyone = [...wall.writing, ...wall.notJoined, ...authors];
  const shorten = (m: WallPerson) => ({ ...m, name: shortName(m, everyone) });
  return { writing: buckets.writing.map(shorten), notJoined: buckets.notJoined.map(shorten) };
}

function PostForm({
  body,
  onBodyChange,
  editing,
  error,
  onSubmit,
  onDelete,
  onLeave,
  onCancel,
}: {
  body: string;
  onBodyChange: (body: string) => void;
  editing: boolean;
  error: string | null;
  onSubmit: (formData: FormData) => void;
  onDelete: () => void;
  onLeave: () => void;
  onCancel: () => void;
}) {
  return (
    <form action={onSubmit} className="flex flex-col gap-2.5">
      <label htmlFor="prayer-request-body" className="text-sm font-semibold">
        Your request
      </label>
      <textarea
        id="prayer-request-body"
        name="body"
        placeholder="What can we pray for?"
        value={body}
        onChange={(event) => onBodyChange(event.target.value)}
        required
        maxLength={1000}
        rows={4}
        className="bg-card border-border focus:border-primary rounded-input min-h-[84px] w-full scroll-mb-28 border-[1.5px] p-3.5 text-base leading-normal outline-none"
      />
      <p className="text-muted-foreground text-sm">Everyone in the group can see this.</p>
      {error && <p className="text-destructive text-sm">{error}</p>}
      <Button type="submit">
        {editing ? "Save" : "Post to the wall"}
      </Button>
      {editing ? (
        <>
          <Button type="button" variant="quiet" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={onDelete}>
            Delete my request
          </Button>
        </>
      ) : (
        <Button type="button" variant="quiet" onClick={onLeave}>
          Not this week
        </Button>
      )}
    </form>
  );
}

export function PrayerWall({
  wall,
  meetingId,
  currentUserId,
  children,
}: {
  wall: Wall;
  meetingId: string;
  currentUserId: string;
  children: React.ReactNode;
}) {
  const [joinState, join] = useActionState(
    orUnreachable(joinPrayerWallAction.bind(null, meetingId)),
    initialState,
  );
  const [submitState, submit, submitPending] = useActionState(
    orUnreachable(postPrayerRequestAction.bind(null, meetingId)),
    initialState,
  );
  const [deleteState, remove] = useActionState(
    orUnreachable(deletePrayerRequestAction.bind(null, meetingId)),
    initialState,
  );
  const [leaveState, leave] = useActionState(
    orUnreachable(leavePrayerWallAction.bind(null, meetingId)),
    initialState,
  );

  const [stage, setStage] = useOptimistic(stageOf(wall), (_: Stage, next: Stage) => next);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [dismissed, setDismissed] = useState<ActionState[]>([]);
  const outcomes = [submitState, deleteState, leaveState];
  const formError = outcomes.find((state) => state.error && !dismissed.includes(state))?.error ?? null;

  const [handled, setHandled] = useState({ submitState, deleteState });
  if (submitState !== handled.submitState || deleteState !== handled.deleteState) {
    const submitChanged = submitState !== handled.submitState;
    const deleteChanged = deleteState !== handled.deleteState;
    setHandled({ submitState, deleteState });
    if ((submitChanged && submitState.success) || (deleteChanged && deleteState.success)) {
      setEditing(false);
      setDraft("");
    }
  }

  const buckets = placeViewer(wall, stage, currentUserId);

  let stageBlock: React.ReactNode;
  if (stage === "writing" || editing) {
    stageBlock = (
      <PostForm
        body={draft}
        onBodyChange={setDraft}
        editing={editing}
        error={formError}
        onSubmit={(formData) => {
          setStage("posted");
          submit(formData);
        }}
        onDelete={() =>
          startTransition(() => {
            setStage("writing");
            remove(new FormData());
          })
        }
        onLeave={() =>
          startTransition(() => {
            setStage("not-in");
            leave(new FormData());
          })
        }
        onCancel={() => {
          setEditing(false);
          setDraft("");
          setDismissed(outcomes);
        }}
      />
    );
  } else if (stage === "not-in") {
    stageBlock = (
      <div className="flex flex-col gap-2.5">
        <Button
          type="button"
          onClick={() =>
            startTransition(() => {
              setStage("writing");
              join(new FormData());
            })
          }
        >
          Share a request
        </Button>
        {joinState.error && <p className="text-destructive text-sm">{joinState.error}</p>}
      </div>
    );
  } else {
    stageBlock = (
      <Button
        type="button"
        variant="quiet"
        disabled={submitPending}
        onClick={() => {
          setEditing(true);
          setDraft(wall.mine?.body ?? "");
        }}
      >
        Edit my request
      </Button>
    );
  }

  return (
    <>
      {stageBlock}
      {children}
      <PrayerBuckets {...buckets} currentUserId={currentUserId} />
      <AssignPrayersButton
        meetingId={meetingId}
        requestCount={wall.requests.length + (stage === "posted" && !wall.mine ? 1 : 0)}
        writing={buckets.writing}
        notJoined={buckets.notJoined}
        currentUserId={currentUserId}
      />
    </>
  );
}
