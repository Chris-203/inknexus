# Design

How InkNexus looks and why. The values are the custom properties at the top of `src/styles.css`; this file says what each is for. Change both together.

## Context

- **What it is:** a mobile app for tracking and reading webtoons and manhwa, mostly used from an iPhone Home Screen. The main action is to continue a series at its next chapter.
- **It should feel:** inked, quick, playful, legible.
- **What to remember about it:** a comic page. Covers are its panels, and the series you are reading is the biggest one.

## Layout

- **One big panel:** My Series' Reading shelf opens with the series read last, set across the shelf with its Continue. A series page and a Browse result open with a big cover, the title at its top and what to do level with its foot. In a list of equals, such as Browse, no row is bigger than the others.
- **Lines between rows** with a cover start at the text, so the covers read as one column.
- Short facts beside each other are set apart by space, not dots.

## Type

- **Bangers** (`--head`, OFL): titles of screens, sheets and big panels, and the initials of a series with no cover. It has capitals only and one weight, so never set it bold or use it for sentences. Never use it for chapter numbers: its 1 and 7 look alike.
- **Comic Neue** (`--body`, OFL): everything else, at 400 and 700.
- **Sizes:** 12, 14, 16, 20 and 28px. Fields are 16px or larger, so iOS does not zoom in on them.

## Color

Eight themes share the same roles. Sumi Ink is the default.

- `--bg`, `--surface`, `--line`: the page, groups and menus on it, and edges.
- `--fill`: the ground of buttons, fields and chips, in place of an outline. Text on it is `--text`; `--muted` is too faint there.
- `--text`, `--muted`: text, and text that supports it.
- `--accent`: only for the main action, new chapters, links, switches that are on, series ticked while selecting, and where you are (the open tab in the tab bar and the current chapter).
- **Picked among choices** (a filter, a source, a view) is `--text` with `--bg` on it, never the accent. Tabs underline the open one.
- `--danger`: removing things and errors.
- Text reaches 4.5:1 on what is behind it in every theme. Check this when adding or changing a theme.

## Shape and depth

- **Corners:** 4px for covers and the new chapters tag in their corner, which always match; 10px for small panels; 16px for groups, menus and sheets; full for buttons, fields and chips.
- **Depth:** what floats over the page has a shadow, `--shadow`, or `--shadow-lg` for a held card and its menu.

## Components

- **Buttons:** a screen's main actions are pills sized to their labels. Secondary actions in a card or sheet are rows. A retry inside a message is a text link.
- **Fields** in the add-a-link forms have their name above them, so it stays in view while typing. Search fields have a magnifier and a placeholder.
- **Pressing** shrinks a button slightly and tints a row. Focus is a 2px ring.
- **Loading** shows gray shapes of what is coming. **Failure messages** say what failed and what to do. **Empty screens** say how to fill them.
- **Touch targets** are at least 44px, also where the control is drawn smaller.

## Motion

Things that slide or settle use `--ease`, in 300ms or less. With reduced motion on, nothing moves.

## Avoid

An icon in a tinted circle over a centered heading, accent on more than the roles above, a new text size or corner radius, and any real cover, character or logo.
