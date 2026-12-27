import { readFileSync } from "node:fs";
import { expect } from "@playwright/test";
import type { Browser, BrowserContextOptions, Page } from "@playwright/test";
import { config } from "dotenv";
import { Pool } from "pg";
import { z } from "zod";

const MAIL = ".e2e-mail.jsonl";
const mailLine = z.object({ to: z.string(), otp: z.string().optional() });

export const expectApp = expect.configure({ timeout: 10_000 });

export const expectWhileStalled = expect.configure({ timeout: 4_000 });

export function memberContext(browser: Browser, options: BrowserContextOptions = {}) {
  const octet = () => Math.floor(Math.random() * 250) + 2;
  return browser.newContext({
    ...options,
    extraHTTPHeaders: { "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` },
  });
}

export async function requestCode(page: Page, email: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expectApp(page.getByLabel("Sign-in code")).toBeVisible();
}

export function latestCode(email: string) {
  const mail = readFileSync(MAIL, "utf8")
    .trim()
    .split("\n")
    .map((line) => mailLine.parse(JSON.parse(line)))
    .findLast((mail) => mail.to === email && mail.otp);
  if (!mail?.otp) throw new Error(`no sign-in code for ${email} in ${MAIL}`);
  return mail.otp;
}

export async function signIn(page: Page, email: string, name: string) {
  await requestCode(page, email);
  await page.getByLabel("Sign-in code").fill(latestCode(email));
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL((url) => url.pathname !== "/sign-in");
  if (page.url().includes("/welcome")) {
    await page.getByLabel("Display name").fill(name);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.waitForURL((url) => url.pathname !== "/welcome");
  }
}

export async function waitPastAutoRefresh(page: Page) {
  await page.waitForTimeout(6_000);
}

export async function resetWhatsNewSeen(email: string) {
  await query(`update "user" set whats_new_seen = 0 where email = $1`, [email]);
}

export async function deletePasskeysFor(email: string) {
  await query(`delete from passkey where user_id = (select id from "user" where email = $1)`, [email]);
}

export async function pushSubscriptionCount(email: string) {
  const rows = await query(
    `select 1 from push_subscriptions where user_id = (select id from "user" where email = $1)`,
    [email],
  );
  return rows.length;
}

async function query(text: string, params: unknown[]) {
  config({ quiet: true });
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    return (await pool.query<Record<string, unknown>>(text, params)).rows;
  } finally {
    await pool.end();
  }
}

export async function renameMeeting(from: string, to: string) {
  await query(`update meetings set title = $2 where title = $1`, [from, to]);
}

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
