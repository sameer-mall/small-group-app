# Studies: Design

**Date:** 2026-12-26
**Status:** Implemented
**Mockups:** "Studies navigation" design canvas (private to the owner)

## Goal

A group works through one study after another. Today meetings hang directly off the group, so a new study would mean a new group and inviting everyone again. Add a study between the group and its meetings.

## Decisions

**Studies**

1. A group has at most one current study. Starting a new one finishes the last.
2. A group can be between studies.
3. Only admins can start, rename or finish a study. Everyone can see past ones.
4. A meeting can belong to no study, for socials and service nights.
5. A finished study keeps its meetings, and they stay editable. Any still upcoming can be moved by editing the meeting.

**What stays with the group:** members, the invite link, recipes, prayers and notes. None of them reset when a study ends.

**Navigation**

6. The five tabs stay. No hamburger menu.
7. One dropdown at the top of Meetings switches both group and study.
8. Opening a past study is a page visit. It doesn't change what Meetings shows.

## Data

New `studies` table:

| Column | Notes |
|---|---|
| `id` | primary key |
| `group_id` | the group, cascade on delete |
| `title` | required |
| `created_by`, `created_at` | |
| `ended_at` | null means current |

- A partial unique index on `group_id` where `ended_at` is null enforces one current study per group.
- `meetings` gains a nullable `study_id`. It keeps `group_id`, so membership checks, notes and notifications don't change.
- Saving a meeting checks that its study belongs to the same group.

**Migration:** each group that has meetings gets a current study named after the group, holding all of them. After release, the owner renames their group and starts the next study, which moves "The Ruthless Elimination of Hurry" to past studies.

## Screens

- **Meetings:** the current study is the title, with its meetings below. Upcoming meetings with no study show here too. Past studies are not repeated here. A group that has never had a study sees all its meetings here, past ones included.
- **Meetings, between studies:** says so, with "Start a new study" for admins, "Plan a meeting", and past studies.
- **Dropdown:** the open group's current study, latest past study, "All studies" and "Start a new study" (admins), then other groups and "Create a group". A group with no current study is labeled "Between studies".
- **All studies** (`/studies`): current, then past, then "Other meetings" for past meetings with no study. Admins get a three-dot menu on the current study with Rename and Finish. Finish asks for confirmation and appears nowhere else.
- **A past study** (`/studies/[id]`): marked Finished, with its meetings and the months it ran ("Sep to Nov 2026").
- **Start a study:** asks for a name. If a study is current, it says that study will be finished, and that any upcoming meetings stay with it. The sheet opens without the keyboard, so that is read first.
- **Plan or edit a meeting:** gains a Study field, set to the current study by default when planning. If that study finishes while the form is open, saving is refused with a message.
- **My prayers, My notes:** the same lists, grouped under study headings, most recent first. Anything with no study, or whose meeting was deleted, goes under "Other meetings".
- **Settings:** gains a "This group" card where admins rename the open group, using the existing rename action. Nothing else on Settings changes, and Rename stays on the Group tab.

## Not included

- Deleting or reopening a study.
- More than one current study in a group.
- Hiding old prayer walls from new members. They can open them, as they can today.

## Testing

- Integration: one current study per group, starting one finishes the last, admin-only actions, a meeting can't use another group's study, and the migration keeps every meeting.
- E2E: start a study, plan a meeting in it, finish it, then find it under All studies.

Ships with a What's new entry.
