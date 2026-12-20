# Fotobut — Development Log

Fotobut is a web photobooth in the Life4Cuts style: take photos with your webcam, retake or rearrange them, lay them out on a template background, and download the result as a PNG.
Requirements and the original plan are in [PLAN.md](PLAN.md).

## Status — 18 Dec 2026

| Area | State |
|------|-------|
| Camera capture, countdown, flash | Done, **not yet tested on a real camera** (see Testing) |
| Retake / upload / delete / reorder | Done, tested |
| 6 layouts | Done, tested |
| 8 backgrounds + custom colour + own image | Done, tested |
| 6 filters, caption, date | Done, tested |
| PNG download | Done, tested |
| Phone layout | Done, tested at 375 px |
| Stickers, AR, sharing, GIF | Not started (next phases) |

## Timeline

### 1. Research — reference site
Studied https://www.beautyplus.com/id/photo-booth and its booth page (`/photo-booth/result`).
What it offers:
- Timer of 3 s, 5 s or 10 s per photo
- 4 photos taken automatically one after another
- Filters (grainy, black & white, vintage, …)
- Frame colours and stickers after shooting
- Upload a photo instead of using the camera
- One-click download of the strip

### 2. Requirements and plan
Wrote [PLAN.md](PLAN.md). Key decisions:
- **Static site, no build step, no dependencies**: `index.html`, `style.css`, `app.js`. Anyone can open or host it.
- **Non-destructive editing**: raw shots are stored untouched. Filter, layout and background are applied only when drawing, so every choice can be changed after shooting.
- **One renderer**: `render()` draws the final full-size image. The on-screen preview is that same canvas scaled down with CSS, so the preview always matches the download.
- **Recommended layouts** beyond 1×4 and 2×2: Strip 1×3, Grid 2×3, Row 3×1, Polaroid 1×1.
- **Out of scope for v1**: stickers, AR effects, sharing/cloud, GIFs.

### 3. Build
**Booth (left panel)**
- Live webcam preview, mirrored like a selfie camera (`getUserMedia`, front camera, up to 1280×960).
- Timer picker (3/5/10 s) and filter picker. The filter also shows live on the camera preview.
- "Take N photos" runs the whole session. N follows the chosen layout. If photos already exist it asks before replacing them.
- "Retake #n" re-shoots only the selected slot.
- "Upload photos": one file replaces the selected slot; several files fill the empty slots in order. Files that can't be read show an error and are skipped.
- If the camera is blocked or missing, the stage says so and upload still works.

**Shot tray**
- One slot per photo in the layout. Click to select.
- Drag & drop to reorder, plus ← → buttons for keyboard and touch users, and ✕ to delete.
- Up to 6 shots are always kept, so switching from a 6-photo layout to a 4-photo one and back loses nothing.

**Frame editor (right panel)**
- Live preview and "Download PNG". The button stays disabled, showing e.g. "3/4 photos", until every slot is filled.
- Layouts, each with a mini icon:

  | Layout | Photos | Output size (px) |
  |--------|--------|------------------|
  | Strip 1×4 | 4 | 640 × 1970 |
  | Grid 2×2 | 4 | 1060 × 1450 |
  | Strip 1×3 | 3 | 640 × 1530 |
  | Grid 2×3 | 6 | 1060 × 1350 |
  | Row 3×1 | 3 | 1320 × 730 |
  | Polaroid | 1 | 880 × 1030 |

- Backgrounds: White, Black, Blush, Sky, Sage, Sunset gradient, Dots, Checker, a custom colour picker, or your own image.
- Filters: Normal, B&W, Vintage, Warm, Cool, Fade.
- Caption (max 40 characters) and an optional date. Text colour switches between dark and light to suit the background, with a shadow on busy backgrounds.

### 4. Testing
Run locally with `python3 -m http.server 8000` (also saved as the `photobooth` entry in `.claude/launch.json`).
The camera is blocked in Claude's preview browser, so photos were simulated with generated images.

| Checked | Result |
|---------|--------|
| Reorder (drag logic and ←/→) | Photo 1 moved to slot 4 correctly |
| Switch to Grid 2×3 + Dots + B&W | Rendered correctly, 6 slots shown |
| Delete a photo | Slot emptied, download shows "5/6 photos" and is disabled |
| Upload 3 files, then 1 file into slot 4 | Empty slots filled in order; single file replaced the selected slot |
| Upload an unreadable file | Error shown, nothing broken |
| PNG export | ~48 KB PNG at full resolution |
| Built-in checks (layout maths, reorder) | All passed, no console errors |
| Phone width 375 px | No horizontal scroll; tray and preview stack cleanly |

Fixes made during testing:
- Caption was hard to read on the Dots background → added a text shadow when the text is light.
- Layout buttons showed internal ids (`grid6`) as tooltips → now show their labels.

**Not yet tested:** a real webcam session (countdown → capture → flash) and drag & drop with a real mouse. Both need a normal browser at http://localhost:8000.

### 5. Naming
Searched for "Foto Bareng": no existing photobooth brand found, but `fotobareng.com` is registered (Nov 2025, parked).
Domain checks on alternatives (whois, 18 Dec 2026):

| Name | .com | .id |
|------|------|-----|
| Cekrek Bareng, Jepret Bareng, Senyum Dulu, Bilik Foto, Kotak Kenangan, Gaya Bareng, Potret Bareng | free | free |
| Momen Bareng, Cekrek, Fotokita | taken | taken |
| Pose Dulu | taken | free |

**Chosen name: Fotobut.** `fotobut.com` is registered (since Jan 2025); `fotobut.id` looked free.
The site title, heading and download filename (`fotobut-<date>.png`) were updated.
Trademark (PDKI) and social media handles have not been checked yet.

## Layouts: 17, matching BeautyPlus (2026-12-20)
Added every layout shape from BeautyPlus's grid panel: tall and edge-to-edge strips, edge-to-edge and wide-border 2×2 grids, 2-photo strip and side by side, square 2×3, a 3×3 grid, and two "big + small" layouts (one small photo on blank paper next to one big photo or a 2×2 grid). Up to 9 photos now. The layout picker draws each thumbnail from the same `geometry()` the PNG uses, so the two can't disagree.

## Redesign built (2026-12-20)
Built [REDESIGN-PLAN.md](REDESIGN-PLAN.md) from the approved design.
- Two views. **Camera view**: the dark booth unit (stage, 3s/5s/10s buttons, round shutter, Retake, Upload) and the tray, with the result on the right. **Edit view**: the camera slides out, the result grows on a dark card, and a tools panel with 5 tabs (Shots, Layout, Frame, Filter, Caption) slides in.
- The Shots tab and the camera tray come from one builder, so they always agree. Retake in the Shots tab goes back to the camera with that slot selected.
- Filter tiles preview the selected photo. The caption on the strip is drawn in Delicious Handrawn; the page re-renders once the font loads.
- Pink gingham background with 4 line doodles, Bagel Fat One + Mali fonts, accent red `#c2384f`.
- Upload and Own image inputs are now keyboard-reachable (they were `hidden` before).

Tested in the preview browser with generated photos (camera is blocked there):

| Checked | Result |
|---------|--------|
| Built-in checks, incl. mode switch keeps photos and Retake-from-Shots lands on the right slot | All passed, no console errors |
| Camera ↔ edit switch at 1024 px | Columns slide, nothing clipped, hidden view is `visibility: hidden` |
| Tabs by keyboard (arrows, Home/End) | Panel follows the selected tab |
| Delete from Shots tab | Download shows "3/4 photos" and is disabled |
| 375 px wide, both views | No sideways scroll, every button ≥ 40 px |
| PNG export | 640 × 1970, handwritten caption |

Not yet tested: a real camera, Safari, reduced-motion setting, a real mouse drag.

## Known limits
- Filters in the downloaded image need canvas filter support: Chrome/Edge/Firefox, Safari 18+. Older Safari downloads the image without the filter.
- Camera needs `https://` or `localhost`.
- Drag & drop doesn't work on touch screens; the ← → buttons cover that.
- Photos only live in the page. Reloading the page loses them.

## Next steps
1. Test a real camera session in Chrome and Safari, desktop and phone.
2. Stickers (the reference site has them).
3. Register `fotobut.id`, check the trademark and social handles.
4. Host it (any static host with HTTPS).
5. Optional: GIF of the session, share links, print size presets.
