# Handwritten prescription (writing canvas)

The doctor writes a prescription by hand, on a full-screen page, with a stylus on a tablet (iPad), a touch laptop, a phone or
a mouse. It replaces the need for a separate digital pad. It sits beside the normal structured "Add a medicine" form; it does
not replace it.

## Status

**Phase 1 (built): the UI and the flow, outpatient only, nothing saved anywhere.** The page lives on this screen only: closing
the consultation loses it. The card in the Medicines tab says "Not saved to the patient record yet."

Later phases below are decided but NOT built.

## What is built (phase 1)

- **Where:** the outpatient consultation, Medicines tab (`practitioner/client/consultation/items-tab.tsx`): a "Write by hand"
  button next to "Add a medicine". Not on an inpatient stay yet.
- **The page** (`practitioner/client/handwriting/`):
  - `handwriting-pad.tsx`: the full-screen overlay (a Dialog made full viewport, plus the browser's Fullscreen API where it
    exists). Top bar: Close, title with the patient's name, Undo, Redo, Full screen, Save. A tool rail on the left (bottom on a
    phone): pen, marker (see-through highlighter), eraser, Move; Colour (10 inks and any colour); Pen width (a slider, quick
    Fine / Medium / Bold, and a "Steady line" switch that ignores pen pressure); Paper (plain, lined, grid, dotted); zoom
    (100% to 400%); "Pen only"; Clear page. Undo and redo keep the whole history; Ctrl or Cmd+Z and Shift+Z work. Closing with
    unsaved writing, and Clear, ask first.
  - `writing-surface.tsx`: the paper, a fixed A5 sheet (1480 x 2100 units) fitted whole into the screen with a 12 px margin.
    Zoomed in, the area scrolls; the page is moved with the Move tool, with two fingers, or with one finger while "Pen only" is on. Pointer Events, so stylus, finger and mouse work the same way. A real pen's pressure makes
    the line thicker and thinner; a finger or mouse gets a steadier line. Palm rejection: finger touches are ignored while a pen
    is in use (and always when "Pen only" is on). The pen's eraser end or button erases. The eraser removes whole strokes.
  - `paint.ts`: draws strokes with `perfect-freehand` (the library tldraw and Excalidraw use) and makes the PNG.
  - `handwritten-card.tsx`: the saved page as a small picture with Edit and Remove.
  - `practitioner/entities/handwriting.ts`: the types, ink colours, pen widths and the page size.
- **The page is stored as strokes**, not as a picture: each stroke keeps its points (x, y, pressure), kind (pen or marker),
  colour and width, in page units (1480 x 2100, an A5 sheet, about 0.1 mm each; the height is kept with the page),
  never screen pixels. So it looks the same on any screen, and can be
  opened again and edited. The PNG is made from the strokes when the doctor saves.
- **Library:** `perfect-freehand` (MIT, a few KB). Everything else is our own code.

## Still to do

1. **Saving (backend).**
   - Upload the PNG and a second file with the strokes (JSON) to FileNest, as the medical records do (folder per patient, fixed
     types and sizes, the server makes the token, the browser never chooses the folder).
   - Write one FHIR `DocumentReference` (type "Prescription"; LOINC 57833-6 is the usual code but the FHIR server does not
     validate LOINC yet, so text first, like the medical records), `subject` the patient, `context.encounter` the visit,
     `content[0]` the PNG, `content[1]` the strokes. Author the doctor.
   - Permissions: `document_reference:create|read|update` for the doctor role (IAM seed). Do NOT reuse the medical-records
     upload action as it is: modules cannot import each other, so the shared part goes to `shared`.
2. **Editing a saved page.**
   - Open it again from the stored strokes. Saving makes a NEW version: the old `DocumentReference` becomes `superseded`
     (`relatesTo` replaces) and stays on record; nothing is overwritten quietly (the same idea as an amended note).
   - Once the pharmacy has prepared it or billing has charged it, block the edit, or allow it only as a new version with a
     reason.
3. **Reading it elsewhere.** The pharmacy (and the patient, and the record) show the PNG through a short-lived signed link, the
   way past records are opened. Only the doctor's editor opens the strokes.
4. **The pharmacy and billing.** A handwritten page is a picture, not structured data. The pharmacist reads it and still needs a
   `MedicationRequest` (name, units) to prepare, price and hand over. Decide: the doctor also adds the medicines in the form, or
   the pharmacist types them from the picture. Until then a handwritten page does not reach billing.
5. **The template layer.** A second, background layer under the ink: clinic name and logo, doctor's name and registration
   number, patient name, age, sex, date, the "Rx" mark, footer. Two layers: the template underneath, the ink (transparent) on
   top. They are merged only when exporting (PNG, later PDF), so changing the template never touches the writing. The template
   is data from the clinic and the visit, not typed by the doctor.
6. **Inpatient.** The same page for a stay's medicines (orders written by hand), once the outpatient flow is settled.
7. **Export as PDF** for printing (A5, with the template).
8. **Polish, when tried on a real tablet:**
   - Page size choice (A5 portrait / A4 / landscape) and more than one page for long prescriptions. On a phone an A5 sheet
     leaves space above and below; a "fit to screen" page shape was tried and taken back (the template needs a known shape).
     Pinch to zoom.
   - A stroke-thickness and smoothing check with the Apple Pencil.
   - The eraser could erase part of a stroke, not only a whole stroke.
   - Keyboard-only users cannot draw; the structured form stays as the accessible way.
   - Possibly read the handwriting with AI into suggestions (like the scribe's suggestions): far later.

## Decisions taken

- Pointer Events and `perfect-freehand`, our own small canvas, not a whiteboard SDK (tldraw needs a licence, Excalidraw is heavy).
- Strokes are the source, the picture is made from them.
- The page is a full-viewport overlay first; the browser's Fullscreen API is added where it works (not on iPhone Safari).
- Ink colours are real colours: the paper is white in both themes.
- No backend in phase 1; the handwritten page is kept in the screen's state only.
