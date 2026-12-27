# Design polish

Approved 2026-12-26 from before and after screens on a design canvas. The app keeps its Hearth look (cream, terracotta, Lora headings). This pass makes it consistent, cuts explanation text, and fixes contrast.

**The rule above all others: everything a person can do today, they can still do afterwards.** Nothing is removed, only moved, renamed or restyled. Server code, permissions and data do not change.

## Colors

| Token | Light | Dark |
|---|---|---|
| Accent (main button) | `#b85c33`, white text | `#b85c33`, white text |
| Quiet button | `#f0e4d1`, text `#4a3a28` | `#3d3025`, text `#eadcc6` |
| Delete or leave button | `#fadcdc`, text `#a31621` | `#54201f`, text `#ffa8a8` |
| Secondary text, placeholders, inactive tabs | `#6f604c` | `#b5a48c` |
| Tint (highlight), text on it | `#f8e6d8`, `#8f4d2e` | `#4a3122`, `#f0b08a` |
| Divider | `#efe6d7` | `#3a2f24` |
| Field border | `#d9c9ae` | `#5a4836` |
| Avatar, text on it | `#e6d8c2`, `#5c4a33` | `#4a3b2a`, `#e2d2b8` |
| Success text | `#56664a` | `#b5c79a` |

Page background, cards and main text stay as they are. Every text and fill pair clears 4.5:1 in both themes. `docs/design/hearth/theme.css` and `src/app/globals.css` stay in step.

## Buttons

Three looks: **solid** for the main action, **quiet** for everything else, **danger** (red text on a red tint, clearly not the quiet beige) for delete, remove and leave. Approve is solid and Deny is quiet; there is no green, outlined or pink button.

One shape, a full pill. Two heights: 50px, full width, 16px semibold; and 36px, 14px semibold, with a 44px tap area. Icon buttons are 36px circles with a 20px icon and a 44px tap area. Every action still has a fill: no floating text buttons.

## Layout

- 20px side padding. Page titles 30px Lora semibold. Card titles 20px. Section labels 14px semibold in sentence case, not uppercase. Body 16px, secondary text 14 or 15px. No other one-off sizes.
- Related items share one card (18px corners) with hairline dividers inside the padding, instead of one card each. Rows that open something end in a chevron.
- Create actions sit at the top right ("+ Plan", "+ Add", "+ New study"), never below a list that grows.
- A page below a tab has a round back button at the left. Its ⋯ menu sits at the right of the same row. The back button keeps its accessible name ("Back to Meetings").
- Dialogs are sheets from the bottom: 26px top corners, 22px Lora title, round close button. Destructive confirmations keep their confirmation step and keep focus on Cancel.
- Tab bar: "My prayers" becomes "Prayers".

## Screens

**Meetings home.** Group switcher and "+ Plan" on one row, then the study title and "5 meetings". Upcoming and Past are grouped cards; each row has a date tile (month over day, tinted for the next meeting), the title, and the weekday for upcoming ones. Between studies: title "Between studies", solid "Start a study" for admins, quiet "+ Plan", past studies in one card.

**Meeting.** Meal title with a quiet "Change". One card of items: the person's name goes under the item, so the right side holds only actions (Claim solid, Release quiet, a round x to remove an added item). The last row adds an item. With no meal, one card with "Meal" and "Pick a recipe". Then the prayer wall card and the note card.

**Prayer wall.** "Share a request" replaces "I'm in": it joins and opens the form, as today. While writing, "Not this week" replaces "I'm out". Requests are rows in one card with name, time and text. Who is writing and who hasn't joined is one small card. Once assigned, "You're praying for" is a tinted card with the request in 23px Lora, above everyone's requests.

**Prayers and notes.** Titles "Prayers", "Notes" and "Note". One card per study, one row per item. The note card shows a lock and "Only you".

**Group.** Rename, change the invite link and Leave move into a ⋯ menu beside the title. The invite link is one row with Copy. Tapping a member opens their actions for admins; nothing is tappable for people without permission.

**Settings.** Grouped rows that fit one screen: profile (photo, name, email; tap to edit name and photo together), then passkey, notifications and appearance (Auto, Light, Dark), then the group name, then What's new and Report a problem, then Sign out. The large photo banner goes.

**Studies.** "+ New study" at the top right. Current, Past and Other meetings are grouped cards.

**Recipes.** "+ Add" at the top right. A recipe has a small quiet "Edit"; Delete moves to the edit page. The recipe form has one row per item with a round x, and an empty last row to add another.

**Signing in.** A small stained-glass window mark (four panes: terracotta, gold, sage, clay) centered above "Small Group" and "Meals, prayer and notes for your group". Then email, "Email me a code", "or", "Continue with Google". The code page says "Check your email" and "Code sent to (address)". Welcome, join, create group and no-group screens follow the same layout without the mark.

## Words

| Screen | Today | After |
|---|---|---|
| Meeting | Pick a recipe and its items become claimable slots. | Cut |
| Meeting | Bringing something else? | Add an item |
| Prayer wall | Tap when you're ready to write one, so the group waits for you. | Cut |
| Prayer wall | Your name shows with it. Everyone in the group can see the wall. | Everyone in the group can see this. |
| Prayer wall | Waiting on Tom Whitfield to post. Prayers can be assigned once everyone who's in has posted. | Waiting on Tom before prayers are assigned |
| Prayer wall | Carry this with you through the week. | Cut |
| Prayers | Requests you've been assigned in (group) | Cut |
| Home | (Study) is finished. Start the next one when your group is ready. | Cut |
| New study | This finishes (study) and moves it to past studies... | (Study) and its meetings move to past studies. |
| Settings | System follows your phone's setting. Saved on this device. | Cut |
| Report a problem | Tell us what you were trying to do... | Includes a screen recording, starting a minute ago, with all text hidden. |
| Sign in | No password needed. We'll email you a 6-digit code. | Cut |

Apply the same judgment to text not listed: one short sentence at most, and none where the title and button already say it. Privacy disclosures and warnings about losing something may be shortened, never dropped. No em dashes.

## How it lands

One pull request for the shared pieces (colors, buttons, sheets, section labels, list card, back row, tab bar), then one each for meetings, prayer and notes, group and settings, studies, recipes, and signing in, all built on the first.
