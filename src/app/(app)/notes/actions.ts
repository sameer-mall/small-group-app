"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { logRefusal } from "@/lib/monitoring";
import { deleteMyNote, saveMyNote, updateMyNote } from "@/lib/notes";

const noteBody = z
  .string()
  .overwrite((body) => body.replace(/\r\n?/g, "\n"))
  .max(10_000);

const keptNoteBody = noteBody.refine((body) => body.trim() !== "");

function isRefusal(err: unknown) {
  return err instanceof Error && (err.message === "forbidden" || err.message === "not-found");
}

export async function saveNoteAction(meetingId: string, body: string): Promise<{ saved: boolean }> {
  const user = await requireUser();
  const note = noteBody.safeParse(body);
  if (!note.success) return { saved: false };
  try {
    await saveMyNote(user.id, meetingId, note.data);
  } catch (err) {
    logRefusal(err);
    if (isRefusal(err)) return { saved: false };
    throw err;
  }
  revalidatePath(`/meetings/${meetingId}`);
  revalidatePath("/notes");
  return { saved: true };
}

export interface ActionState {
  error: string | null;
  success: boolean;
}

export async function updateNoteAction(noteId: string, body: string): Promise<{ saved: boolean }> {
  const user = await requireUser();
  const note = keptNoteBody.safeParse(body);
  if (!note.success) return { saved: false };
  try {
    await updateMyNote(user.id, noteId, note.data);
  } catch (err) {
    logRefusal(err);
    if (isRefusal(err)) return { saved: false };
    throw err;
  }
  revalidatePath(`/notes/${noteId}`);
  revalidatePath("/notes");
  return { saved: true };
}

export async function deleteNoteAction(
  noteId: string,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  try {
    await deleteMyNote(user.id, noteId);
  } catch (err) {
    logRefusal(err);
    if (err instanceof Error && err.message === "not-found") {
      return { error: "That note is already gone.", success: false };
    }
    if (err instanceof Error && err.message === "forbidden") {
      return { error: "Only group members can do that.", success: false };
    }
    throw err;
  }
  revalidatePath("/notes");
  redirect("/notes");
}
