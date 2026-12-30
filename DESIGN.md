# Design

How InkNexus looks and why. The values are the custom properties at the top of `src/styles.css`; this file says what each is for. Change both together.

## Context

- **What it is:** a mobile app for tracking and reading webtoons and manhwa, mostly used from an iPhone Home Screen. The main action is to continue a series at its next chapter.
- **It should feel:** inked, quick, playful, legible.
- **In three words:** lettered, dark, direct.
- **What to remember about it:** the chapter you are on is the loudest thing on every screen.

## Signature: chapter numbers are lettered

A comic's titles and captions are hand lettered, so the app letters the same things in Bangers: titles, section names, shelf names and every chapter number. On a cover, the chapter sits in a caption box set into the corner, like a caption in a comic panel, with new chapters in a second box under it. Everything else is in the body font.

## Type

- **Bangers** (`--head`, OFL): lettering, as above. It has capitals only and one weight, so never set it bold or use it for sentences.
- **Comic Neue** (`--body`, OFL): everything else, at 400 and 700.
- **Sizes:** 12, 14, 16, 20 and 28px. Fields are 16px or larger, so iOS does not zoom in on them.

## Color

Eight themes share the same roles. Sumi Ink is the default.

- `--bg`, `--surface`, `--line`: the page, what sits on it, and edges.
- `--text`, `--muted`: text, and text that supports it.
- `--accent`: only for what to do next, what is new, switches that are on, and where you are (the current tab and chapter). One filled accent button per screen where possible.
- **Picked among choices** (a filter, a sort, a source, a view) is `--text` with `--bg` on it, never the accent.
- `--danger`: removing things and errors.
- Text reaches 4.5:1 on what is behind it in every theme: `--text`, `--muted` and `--accent` on `--bg` and `--surface`, and `--on-accent` on `--accent`. Check this when adding or changing a theme.

## Shape and depth

- **Corners:** 6px for covers, 10px for controls, 16px for cards and sheets, full for pills.
- **One edge:** a floating bar, button, menu or message has a border and no shadow. Sheets and the drawer keep a shadow, since they are the same color as the page behind them.
- **Lines between rows** with a cover start at the text, so the covers read as one column.

## Components

- **Buttons:** a screen's main actions are pills sized to their labels. Secondary actions in a card or sheet are rows. A retry inside a message is a text link.
- **Fields** in a form have their name above them. Search fields have a magnifier and a placeholder.
- **Pressing** shrinks a button slightly and tints a row. Focus is a 2px accent ring.
- **Loading** shows gray shapes of what is coming. **Failure messages** say what failed and what to do. **Empty screens** say how to fill them.
- **Touch targets** are at least 44px, also where the control is drawn smaller.

## Motion

Things that slide or settle use `--ease`, in 300ms or less, moving only transforms and opacity. With reduced motion on, nothing moves.

## Avoid

An icon in a tinted circle over a centered heading, accent on more than the roles above, borders and shadows together on floating controls, a new text size or corner radius, and any real cover, character or logo.
