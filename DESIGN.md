---
name: Tyler Le
description: A sculpted portrait at the Golden Gate and an engineering portfolio set against the bay at twilight.
colors:
  night: "#060619"
  white: "#fffaf2"
  mist: "#c0bfd7"
  ember: "#ff986c"
  line: "#343449"
typography:
  display:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "clamp(5.8rem, min(11.5vw, 17svh), 13rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "clamp(2.65rem, 5.5vw, 5.25rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "clamp(1.35rem, 2.2vw, 1.9rem)"
    fontWeight: 700
    letterSpacing: "-0.035em"
  role:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "clamp(1.3rem, min(2.2vw, 3.4svh), 2.3rem)"
    fontWeight: 500
    letterSpacing: "-0.025em"
  body:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "1.1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
  caption:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
rounded:
  capsule: "2rem"
  capture: "1rem"
spacing:
  edge: "clamp(1.25rem, 5.4vw, 7rem)"
  section: "clamp(4.5rem, 11svh, 8rem)"
  navigation: "clamp(1.5rem, 3.6vw, 4rem)"
  column: "1.5rem"
components:
  navigation:
    textColor: "{colors.white}"
    typography: "{typography.label}"
  resume:
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.capsule}"
    padding: "0.65rem 1.25rem"
  resume-hover:
    textColor: "{colors.ember}"
  employer:
    typography: "{typography.title}"
    textColor: "{colors.white}"
  employer-open:
    textColor: "{colors.ember}"
  text-link:
    textColor: "{colors.white}"
    typography: "{typography.label}"
  preview-links:
    textColor: "{colors.mist}"
    typography: "{typography.label}"
  preview-links-current:
    textColor: "{colors.white}"
  capture:
    width: "min(100%, 21rem)"
    rounded: "{rounded.capture}"
---

# Tyler Le

## Overview

**Creative North Star: "The Golden Gate at twilight"**

The bridge in Tyler’s photograph anchors the illustrated bay. Warm light catches the edges of the sculpted portrait and the windows across the water. The bay returns behind the contact links, carrying the opening scene through to the close.

The landscape fades into deep indigo beneath the name and role. The reading area keeps that color, with short lines of text and fine rules between employers. Bright ivory lettering and a small orange period connect the headings to the portrait.

**Key Characteristics:**

- Faceted silhouettes and warm light along the horizon
- Bold geometric headings with an ember period
- Quiet, flat rows that expand in place

## Colors

### Primary

**Ember** echoes the lights on the bridge. Use it for the period, open employer names, link underlines, hover states and keyboard focus.

### Neutral

**Night** fills the reading area and meets the edges of both illustrations. **Ivory** is the white used for headings and links. **Mist** softens dates, captions and supporting copy. **Line** separates rows and the footer navigation.

## Typography

Self-host Space Grotesk for names and headings, and DM Sans for the role, prose, dates and controls. Both fall back to sans-serif.

- **Display and headline** use tight tracking and single line spacing. The name crosses the shoulders, leaving the face clear.
- **Title** sets the employer in bold beside a regular-weight job title. Dates use tabular figures.
- **Role** keeps the employer wordmark inline with the job title. Scale the mark to the letters (1.21em high).
- **Body** runs to 65ch in career entries and 36ch in the two-column project layout. Use ivory semibold for a key outcome.
- **Label and caption** preserve normal capitalization and distinguish actions from supporting details.

**The Heading Rule.** End the name and section headings with an ember period. Hide the decorative punctuation from assistive technology.

## Layout

The opening scene fills at least one small viewport height, with a 36rem minimum. Center the portrait between the header and lower controls. Both rows use equal outer columns to keep the navigation and down arrow centered. The next section begins directly below the scene.

Center the reading area within 68rem and preserve fluid outer margins. Align expanded descriptions with the job title. Give the project copy and preview equal columns with an 8% gap.

- At aspect ratios of 9:10 or narrower, use the vertical bay illustration and size the portrait to the smaller of 84vw and 49svh.
- At 55rem and below, move the job title under the employer and let descriptions use the full row.
- At 44rem and below, put navigation on its own line and stack project copy over the preview. Body text becomes 1rem.
- At 23rem and below, give dates their own line and tighten control spacing.
- In landscape at heights up to 36rem, reduce the portrait to 14rem and the scene minimum to 30rem.

## Elevation & Depth

Sparse pinprick stars continue the opening sky across the dark reading sections. A soft text shadow separates the name from the shoulders. The career rows and links sit directly on the page without box shadows. The bay illustration returns at the contact section, with its horizon set below the copy. With reduced motion, hold the opening scene still and disable star animation and smooth scrolling.

## Shapes

The cut TL monogram echoes the angles of the hills. The illustrated bust fades into the scene at the shoulders. Enclose the résumé link in a thin capsule and crop the project image to a gently rounded rectangle.

## Components

- **Navigation.** Keep the section names visible. Use an outlined résumé link with a diagonal arrow. Hover changes the label and outline to ember. Keyboard focus uses an ember outline (3px with a 5px offset).
- **Experience.** Use native disclosures with fine horizontal rules. The current role starts open. Only one job is expanded at a time. Opening a row turns its employer and indicator ember and changes the plus to a minus. Keep other rows available and preserve links to individual roles.
- **Project preview.** Underline the current screen in ember. Keep each label linked to its image. Display the upper portion in a 3:4 crop that opens the full screenshot. Keep the demo data caption visible.
- **Text links.** Use a fine ember underline and diagonal arrow for the repository and email address.

## Do's and Don'ts

- Do check that Tyler’s face and role remain visible at each viewport size.
- Do keep the heading, role and navigation legible when motion is off.
- Do preserve keyboard focus and the shape change on open disclosures.
- Don't place navigation or text across the eyes.
- Don't cover career details with an overlay.
