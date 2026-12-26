export const GOOGLE_PHOTO_SIZE = 1024;

const SIZE_OPTION = /=[swh]\d+(-[a-z0-9]+)*$/i;

export function largeGooglePhoto(url: string): string;
export function largeGooglePhoto(url: string | null): string | null;
export function largeGooglePhoto(url: string | null): string | null {
  if (!url) return url;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (!parsed.hostname.endsWith(".googleusercontent.com")) return url;
  const sized = `=s${GOOGLE_PHOTO_SIZE}-c`;
  return SIZE_OPTION.test(url) ? url.replace(SIZE_OPTION, sized) : `${url}${sized}`;
}
