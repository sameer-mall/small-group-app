import { del as blobDel, put as blobPut } from "@vercel/blob";
import { env } from "@/lib/env";
import type { Env } from "@/lib/env";

export interface AvatarStorage {
  put(pathname: string, bytes: Buffer, contentType: string): Promise<string>;
  del(url: string): Promise<void>;
  owns(url: string): boolean;
}

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export const blobStorage: AvatarStorage = {
  async put(pathname, bytes, contentType) {
    const blob = await blobPut(pathname, bytes, {
      access: "public",
      contentType,
      addRandomSuffix: false,
      cacheControlMaxAge: ONE_YEAR_SECONDS,
    });
    return blob.url;
  },
  async del(url) {
    await blobDel(url);
  },
  owns(url) {
    try {
      return new URL(url).hostname.endsWith(".blob.vercel-storage.com");
    } catch {
      return false;
    }
  },
};

export const inlineStorage: AvatarStorage = {
  put(_pathname, bytes, contentType) {
    return Promise.resolve(`data:${contentType};base64,${bytes.toString("base64")}`);
  },
  del() {
    return Promise.resolve();
  },
  owns(url) {
    return url.startsWith("data:");
  },
};

export function selectStorage(
  e: Pick<Env, "BLOB_READ_WRITE_TOKEN" | "BLOB_STORE_ID" | "VERCEL_OIDC_TOKEN" | "VERCEL_ENV">,
): AvatarStorage | null {
  if (e.BLOB_READ_WRITE_TOKEN) return blobStorage;
  if (e.BLOB_STORE_ID && (e.VERCEL_ENV || e.VERCEL_OIDC_TOKEN)) return blobStorage;
  if (e.VERCEL_ENV) return null;
  return inlineStorage;
}

export const avatarStorage = selectStorage(env);
export const avatarsEnabled = avatarStorage !== null;
