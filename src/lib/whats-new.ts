import { itemAt } from "@/lib/item-at";

export interface Release {
  id: number;
  date: string;
  title: string;
  body: string;
}

export const releases: Release[] = [
  {
    id: 9,
    date: "2026-12-26",
    title: "One group, many studies",
    body: "Your group can now start a new study without anyone joining again. Tap your group's name on Meetings to look back at past studies. Group admins can start studies there, and can rename the group in Settings.",
  },
  {
    id: 8,
    date: "2026-12-06",
    title: "The prayer bowl is now a prayer wall",
    body: "Everyone in your group can now see prayer requests as they come in, with names, including past weeks. When you're done sharing, tap Assign prayers and each of you gets one to pray for.",
  },
  {
    id: 7,
    date: "2026-11-22",
    title: "Sign in with Face ID",
    body: "Turn on Face ID or fingerprint sign-in in Settings, and next time your phone signs you in without an email code.",
  },
  {
    id: 6,
    date: "2026-10-11",
    title: "Put a face to your name",
    body: "Add a photo of yourself from Settings and the group sees it next to your name on the member list and meal sign-ups. Signed in with Google? Your Google photo shows until you pick another.",
  },
  {
    id: 5,
    date: "2026-10-09",
    title: "Back buttons, and a Settings tab",
    body: "Tap Back at the top of a screen to return to where you were, like from My notes to your meeting. Settings now has its own tab at the bottom of the screen.",
  },
  {
    id: 4,
    date: "2026-10-08",
    title: "Notifications, and a Settings screen",
    body: "Open Settings to turn on notifications and hear when a meeting, meal, or recipe is added. Your name, appearance, and What's new live there now too.",
  },
  {
    id: 3,
    date: "2026-10-05",
    title: "The prayer bowl waits for everyone",
    body: "The bowl can't be drawn until everyone who's in has written a request. Joined by mistake? Tap I'm out to leave the bowl.",
  },
  {
    id: 2,
    date: "2026-10-05",
    title: "Change your name anytime",
    body: "Made a typo when you signed up? Tap Edit name under Settings to change how your name shows to your group.",
  },
  {
    id: 1,
    date: "2026-10-05",
    title: "Smoother on iPhone",
    body: "The app opens to a splash screen instead of a black screen, and buttons, dialogs, and date fields fit small screens better.",
  },
];

export const latestRelease = itemAt(releases, 0);
export const LATEST_RELEASE_ID = latestRelease.id;

export const POPUP_LIMIT = 3;

export function unseenReleases(seen: number, list: Release[] = releases): Release[] {
  return list.filter((release) => release.id > seen);
}

export function whatsNewPopup(seen: number, list: Release[] = releases) {
  const unseen = unseenReleases(seen, list);
  return {
    releases: unseen.slice(0, POPUP_LIMIT),
    newestId: unseen[0]?.id ?? 0,
    hasMore: unseen.length > POPUP_LIMIT,
  };
}
