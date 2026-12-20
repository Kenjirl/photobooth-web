# Fotobut — Requirements & Plan

Reference: https://www.beautyplus.com/id/photo-booth (Life4Cuts-style online booth).
What the reference does: pick a 3/5/10 s timer, pick a filter, press start → it takes 4 photos in a row,
then you pick a frame colour, add stickers, and download the strip. It also lets you upload photos instead of using the camera.

## Requirements

### Must have (this build)
| # | Requirement | Notes |
|---|-------------|-------|
| R1 | Live webcam preview (mirrored, like a selfie) | `getUserMedia`; needs https or localhost |
| R2 | Countdown timer 3 / 5 / 10 s with flash | Same choices as the reference |
| R3 | Auto session: take all N photos in a row | N comes from the layout |
| R4 | Retake any single photo | Select a slot → Retake |
| R5 | Change a photo by uploading one instead | Also the fallback when there is no camera |
| R6 | Re-arrange photos | Drag & drop, plus ← → buttons (keyboard / touch) |
| R7 | Delete a photo | Slot goes back to empty |
| R8 | Layouts: 1×4 strip, 2×2 grid, plus recommended extras | See below |
| R9 | Template backgrounds | Solid colours, gradient, patterns, custom colour, own image |
| R10 | Filters (normal, B&W, vintage, warm, cool, fade) | Changeable after shooting; non-destructive |
| R11 | Caption + optional date on the frame | |
| R12 | Download the final image as PNG | Full resolution, not the preview size |
| R13 | Works on desktop and phone | Responsive, tap targets ≥ 40 px |

### Recommended layouts
| Layout | Photos | Why |
|--------|--------|-----|
| Strip 1×4 | 4 | Classic Life4Cuts strip |
| Grid 2×2 | 4 | Square-ish, good for Instagram |
| Strip 1×3 | 3 | Shorter strip, fast session |
| Grid 2×3 | 6 | Group shots / more poses |
| Row 3×1 | 3 | Landscape, good for a story banner |
| Polaroid 1×1 | 1 | Single portrait shot |

Switching layout keeps every photo already taken (nothing is thrown away when you go from 6 to 4 and back).

### Out of scope for now (possible next phases)
- Stickers / drag-able decorations (the reference has them)
- AR effects, beauty retouch, AI poses
- Share links / cloud upload / printing
- GIF / boomerang of the session

## Architecture
Static site, no build step, no dependencies: `index.html`, `style.css`, `app.js`.
- Raw shots are kept as canvases/bitmaps; filters, layout and background are applied only when drawing → every choice stays editable.
- One `render()` draws the final frame onto a full-size canvas; the preview is that same canvas scaled with CSS, so what you see is what you download.
- Layout geometry is computed from `cols × rows × cell size` + padding/gap/footer.

## Work plan
1. **Booth**: camera, timer, countdown + flash, auto session, upload fallback.
2. **Shot tray**: select, retake, delete, drag reorder, arrow reorder.
3. **Composer**: layouts, templates, filters, caption/date, live preview.
4. **Export**: PNG download at full resolution.
5. **Test**: run locally, check each layout/template, reorder, retake, download.

## Run
```bash
cd photobooth-web && python3 -m http.server 8000
```
Open http://localhost:8000 (camera only works on localhost or https).
