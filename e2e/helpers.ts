import { readFileSync } from "node:fs";
import { expect, type Browser, type BrowserContextOptions, type Page } from "@playwright/test";
import { config } from "dotenv";
import { Pool } from "pg";

const MAIL = ".e2e-mail.jsonl";

// Most assertions follow a server action + revalidatePath (or a navigation to
// a page whose data a prior action just mutated). Under CI/worker load that
// round trip has been observed to take ~1-4s+, well past Playwright's 5s
// default expect timeout, so those assertions use this longer-timeout expect
// instead. Plain fast-path checks (e.g. URL checks) can stay on `expect`.
export const expectApp = expect.configure({ timeout: 10_000 });

// Each simulated member signs in from their own client IP, as real members
// on their own devices do. Better Auth limits sign-in code requests per IP
// (10 per 60s), and without this every member in the suite shares localhost's one bucket.
export function memberContext(browser: Browser, options: BrowserContextOptions = {}) {
  const octet = () => Math.floor(Math.random() * 250) + 2;
  return browser.newContext({
    ...options,
    extraHTTPHeaders: { "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` },
  });
}

// Leaves the page on the code step, with the code in the mailbox file.
export async function requestCode(page: Page, email: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  // The code step only renders after the send call returns, and the file
  // transport writes before it does — so the code is on disk by now.
  await expectApp(page.getByLabel("Sign-in code")).toBeVisible();
}

export function latestCode(email: string) {
  // Pick the newest code addressed to *this* email, not simply the last line.
  // Spec files run in parallel and share one mailbox file, so "the last line"
  // is whichever worker wrote most recently — which silently signs this page
  // in as somebody else's user.
  const mail = readFileSync(MAIL, "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as { to: string; otp?: string })
    .findLast((mail) => mail.to === email && mail.otp);
  if (!mail?.otp) throw new Error(`no sign-in code for ${email} in ${MAIL}`);
  return mail.otp;
}

export async function signIn(page: Page, email: string, name: string) {
  await requestCode(page, email);
  await page.getByLabel("Sign-in code").fill(latestCode(email));
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  // Sign-in navigates client-side; wait until it has left /sign-in before
  // deciding whether this is a first-time user landing on /welcome.
  await page.waitForURL((url) => url.pathname !== "/sign-in");
  if (page.url().includes("/welcome")) {
    await page.getByLabel("Display name").fill(name);
    await page.getByRole("button", { name: "Continue" }).click();
    // The welcome form saves the name, then navigates client-side to `next`.
    // Wait until it has left /welcome: a caller that navigates straight away
    // can otherwise reach a page before the name is saved, and requireUser
    // sends a nameless user back to /welcome.
    await page.waitForURL((url) => url.pathname !== "/welcome");
  }
}

// Puts a member back before every What's new entry, where the migration left
// everyone who joined before it existed. New accounts start caught up, so a
// test can't see the popup any other way. CI sets DATABASE_URL; locally it
// comes from .env unless already exported.
export async function resetWhatsNewSeen(email: string) {
  await query(`update "user" set whats_new_seen = 0 where email = $1`, [email]);
}

// Removing a member's passkeys as if from another device: the server forgets
// them while this browser still holds the credential and the cookie.
export async function deletePasskeysFor(email: string) {
  await query(`delete from passkey where user_id = (select id from "user" where email = $1)`, [email]);
}

// One statement against the test database. CI sets DATABASE_URL; locally it
// comes from .env unless already exported.
async function query(text: string, params: unknown[]) {
  config({ quiet: true });
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await pool.query(text, params);
  } finally {
    await pool.end();
  }
}

// A meeting renamed behind the app's back: nothing revalidates, so a screen
// only shows the new title once it asks the server again.
export async function renameMeeting(from: string, to: string) {
  await query(`update meetings set title = $2 where title = $1`, [from, to]);
}

// Holds every session lookup until released, the way a sleeping database holds
// a cold launch: the server has the request and can't yet say who it's for.
// Spec files run in parallel against one database, so other tests wait too;
// keep what runs before release() short.
export async function stallSessions() {
  config({ quiet: true });
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  await client.query("begin");
  await client.query(`lock table "session" in access exclusive mode`);
  return async function release() {
    await client.query("rollback");
    client.release();
    await pool.end();
  };
}
