import { eq } from "drizzle-orm";
import sharp from "sharp";
import { z } from "zod";
import { db } from "@/db/client";
import { user } from "@/db/schema";
import { avatarStorage } from "@/lib/avatar-storage";
import type { AvatarStorage } from "@/lib/avatar-storage";
import { reportAvatarCleanupFailure } from "@/lib/monitoring";

export const AVATAR_SIZE = 1024;
const MAX_UPLOAD_BYTES = 1_000_000;
const CONTENT_TYPE = "image/webp";

export const UNREADABLE_PHOTO = "That photo couldn't be read. Try a different one.";

export const avatarForm = z.object({
  photo: z
    .file({ error: UNREADABLE_PHOTO })
    .min(1, UNREADABLE_PHOTO)
    .max(MAX_UPLOAD_BYTES, UNREADABLE_PHOTO),
});

export async function processAvatar(input: Buffer): Promise<Buffer> {
  try {
    return await sharp(input, { limitInputPixels: 50_000_000 })
      .rotate()
      .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: "cover" })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new Error("unreadable-image");
  }
}

async function currentImage(userId: string): Promise<string | null> {
  const [row] = await db.select({ image: user.image }).from(user).where(eq(user.id, userId));
  if (!row) throw new Error("not-found");
  return row.image;
}

async function forget(url: string | null, storage: AvatarStorage) {
  if (!url || !storage.owns(url)) return;
  try {
    await storage.del(url);
  } catch (err) {
    reportAvatarCleanupFailure(err);
  }
}

export async function saveAvatar(
  userId: string,
  input: Buffer,
  storage: AvatarStorage | null = avatarStorage,
): Promise<string> {
  if (!storage) throw new Error("unavailable");
  const previous = await currentImage(userId);
  const bytes = await processAvatar(input);
  const url = await storage.put(
    `avatars/${userId}/${crypto.randomUUID()}.webp`,
    bytes,
    CONTENT_TYPE,
  );
  const updated = await db
    .update(user)
    .set({ image: url })
    .where(eq(user.id, userId))
    .returning({ id: user.id });
  if (updated.length === 0) {
    await forget(url, storage);
    throw new Error("not-found");
  }
  await forget(previous, storage);
  return url;
}

export async function removeAvatar(
  userId: string,
  storage: AvatarStorage | null = avatarStorage,
): Promise<void> {
  const previous = await currentImage(userId);
  await db.update(user).set({ image: null }).where(eq(user.id, userId));
  if (storage) await forget(previous, storage);
}
