# Fotobut — Redesign plan

Build the approved design into the site.
Design canvas: [Fotobut edit mode](https://claude.ai/artifact/BYJfACv6Caw4DXkP5LRGFV), boards **Final · camera** and **Final · edit**.
Still a static site with no build step: only `index.html`, `style.css` and `app.js` change.

## What changes for the user

| Now | After |
|-----|-------|
| Camera left, result right, all editing controls under the result | Two views. **Camera view**: camera left, result right. **Edit view**: the camera slides away, the result grows on the left, and a tools panel with 5 tabs appears on the right |
| Filter picker sits under the camera | Filter moves to the Filter tab. The live camera preview still shows the chosen filter |
| Delete, reorder and retake only in the shot tray | Also in the **Shots** tab. Retake there slides back to the camera with that slot selected |
| Light, plain page with a serif title | Pink gingham background with 4 huge doodles, a centred logo, and a dark booth unit around the camera |
| Georgia + system font | Bagel Fat One (logo, headings), Mali (all UI text), Delicious Handrawn (caption on the strip) |

## Decisions already made

- **Logo**: "Fotobut" centred at the top, no tagline. Hidden in edit view so the photo gets the height.
- **Edit view look**: design B. The result sits on a dark card (`#2b2420`), with Back to camera at the top left and **Download PNG at the top right**.
- **Tools panel**: design C's tools in B's look. A vertical tab column on the right edge, in this order: Shots, Layout, Frame, Filter, Caption. The panel stays in place and scrolls on its own; the result scrolls with the page.
- **Frame tab**: B's square swatches, 3 columns, red ring on the selected one, then Custom colour and Own image.
- **Background**: gingham plus 4 huge line doodles:
  - heart, top left, tilted 30° right
  - camera, bottom left, tilted 50° left
  - smiley, top right
  - star, bottom right

  They are decoration only and never sit behind text.
- **Accent red**: `#d9485f` → `#c2384f`. White text on the old red is 4.16:1 contrast, below the 4.5:1 minimum; the new red reaches 5.29:1.

## Work plan

### 1. Page structure (`index.html`)
- Header: just `<h1>Fotobut</h1>`, centred.
- Make `<main>` a 3-column grid: camera / result / tools. Add a `data-mode="shoot|edit"` attribute that the CSS switches on.
- **Camera column**: the booth unit, made of:
  - the stage (video, countdown, flash)
  - a control bar: timer as 3 buttons, round shutter (`aria-label="Take N photos"`), Retake #n, Upload
  - "Your shots" heading and the tray underneath
- **Result column**: a top bar with the mode button on the left (Edit ↔ Back to camera, `aria-expanded`) and Download PNG on the right. Under it, the preview canvas on its mat.
- **Tools column**: a `role="tablist"` with 5 `role="tab"` buttons and one `role="tabpanel"` per tab. Move the existing layout, background, custom colour, own image, caption and date controls into their tabs, and keep their ids so the JS keeps working.
- Background: 4 inline SVG doodles with `aria-hidden="true"`, absolutely positioned behind the content.
- Font `<link>` to Google Fonts: Bagel Fat One, Mali 400/600/700, Delicious Handrawn.

### 2. Styles (`style.css`)
- Swap the colour and font variables; `--accent: #c2384f`.
- Page background: two `repeating-linear-gradient`s for the gingham on `#faf6f1`.
- Root `overflow: clip`, so the doodles can hang off the edges without adding scrollbars. It must be `clip`, not `hidden`: `hidden` would stop the tools panel from staying in place.
- Mode switch: animate `grid-template-columns` between `1.4fr 1fr 0fr` and `0fr 1.4fr 1fr` over .45 s.
  - Use `minmax(0, Nfr)` for every column, so the browser can animate between them.
  - The hidden column gets `visibility: hidden` (also removes it from Tab order) and `overflow: hidden`.
- Tools column: `position: sticky; top: 16px; max-height: calc(100vh - 32px)`, with the tab panel set to `overflow: auto`.
- Edit view: the result card and mat turn dark, and the header is hidden.
- Phone (under 860 px): stack the columns, hide the inactive view with `display: none`, and turn off sticky.
- `prefers-reduced-motion`: no slide and no colour fades.

### 3. Behaviour (`app.js`)
- `state.mode` and `state.tab`, plus `setMode(m)`, which sets `data-mode` and moves focus to the mode button. The mode button only toggles.
- Tabs: click and ← → / ↑ ↓ arrow keys move between tabs (standard ARIA tabs pattern); Home/End jump to the first and last tab.
- The **Shots tab** builds its list from the same `state.shots`, with ←, →, ✕ and Retake per photo. Reuse `reorder()` and `move()` as they are. Retake calls `state.selected = i; setMode('shoot')`.
- Timer: the radios become 3 buttons with `aria-pressed`; `shoot()` reads `state.timer`.
- Filter: build the Filter tab tiles from `FILTERS`. Each tile shows the selected photo (or the first one) with that filter applied, and the video still gets `style.filter`.
- `renderTray()` drives both the camera tray and the Shots tab, so they never disagree.
- Canvas caption: draw it in Delicious Handrawn. Before the first `render()`, wait for `document.fonts.load("48px 'Delicious Handrawn'")`, otherwise the first PNG can come out in a fallback font.
- Keep the existing download rule: disabled until every slot is filled, with a label showing e.g. "3/4 photos".

### 4. Tests
Add to the `console.assert` self-checks:
- switching mode keeps photos and the selected slot
- Retake from the Shots tab lands on the camera with the right slot

Manual pass in Chrome and Safari, desktop and phone width:
- [ ] Take 4 → Edit → reorder → change frame, filter and caption → Download. The PNG matches the preview, including the handwritten caption.
- [ ] Retake #3 from the Shots tab, then return to edit view. Nothing else changed.
- [ ] With the keyboard only: reach Edit, switch tabs with arrow keys, then Back. Focus never lands in the hidden view.
- [ ] Long strip (Strip 1×4) in edit view: the page scrolls while the tools panel stays in place.
- [ ] 375 px wide: no sideways scrolling, doodles clipped, every button at least 40 px.
- [ ] Reduced motion on: views switch with no slide.
- [ ] Camera blocked: the message shows, and Upload and the whole edit view still work.

### 5. Docs
Update DEVLOG.md with what was built and the test results, and refresh the screenshots or notes in PLAN.md.

## Order and size
1 → 2 → 3 → 4 → 5, each a working state. Steps 1–2 can be checked visually before any JS changes.
Most of the work is step 3: the tab panel and the Shots list. The rest is moving existing controls.

## Not in this round
Stickers, the GIF of a session, share links, and a dark theme toggle (the edit view's dark card covers the need).
