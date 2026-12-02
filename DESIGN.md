---
name: Tyler Le — Experience Map
description: Seven open-air exhibits on a drivable California coastal island at blue hour.
colors:
  sky-violet: "#4c3c95"
  dusk-fill: "#a4b1ff"
  peach-key: "#ffd3ad"
  enamel: "#204c50"
  beacon-lens: "#ffe3a1"
  seafoam: "#62d6be"
  shell: "#fff0ca"
  accent: "#ffd18b"
  console: "#382b41"
  ink: "#fff4dd"
  muted: "#d4c7ba"
  background: "#292032"
  rule: "#68596a"
  keycap: "#fff0ce"
  signboard: "#362e3c"
  sign-type: "#fff3da"
  pin-border: "#302b34"
  pin-face: "#fff6de"
typography:
  project-title:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "clamp(1.7rem, 4vw, 2.7rem)"
    fontWeight: 600
    lineHeight: 1.07
    letterSpacing: "-0.035em"
  stop-title:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "1.22rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "0.055em"
  route-stop:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.23
  body:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.5
  stop-body:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "0.91rem"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  keycap: "7px"
  sign: "3px"
  console: "10px"
  panel: "12px"
spacing:
  gutter: "clamp(0.65rem, 3vw, 3rem)"
components:
  route-stop:
    textColor: "{colors.ink}"
    typography: "{typography.route-stop}"
    padding: "0.45rem 0 0.45rem 1.45rem"
  view-switch:
    backgroundColor: "{colors.console}"
    textColor: "{colors.ink}"
    rounded: "{rounded.console}"
    padding: "0.5rem 0.75rem"
  drive-key:
    backgroundColor: "{colors.keycap}"
    textColor: "{colors.console}"
    rounded: "{rounded.keycap}"
  stop-note:
    backgroundColor: "{colors.signboard}"
    textColor: "{colors.sign-type}"
    rounded: "{rounded.sign}"
    padding: "0.9rem 1rem 1rem"
  atlas-pin:
    backgroundColor: "{colors.pin-face}"
    size: "13px"
  preview-tab:
    textColor: "{colors.muted}"
    padding: "0.2rem 0"
---

# Design System for Tyler Le

## Overview

**Creative North Star: "A coastal island at blue hour"**

A seafoam cab-over surf van starts beside a freestanding TYLER LE sculpture. A board rides on the shell-colored roof. The van, ribbed harbor beacons and slatted timber benches use original geometry. Poppies flank the plaza’s heavy, cream-faced letter blocks. The van slows as it pushes them. Impacts transfer momentum between blocks, which slide and turn until ground friction brings them to rest in their new positions. Seven original open-air exhibits line a coastal loop road.

The visitor can leave the pavement, cross a lawn and approach an exhibit from another side. Portfolio text stays inside the game, with destination notes at the exhibits and Tyler’s profile, project, résumé and contact links in the route menu.

**Key Characteristics:**

- An oblique camera that follows the van and an orthographic atlas of the same island
- Cream uppercase stop names on enamel teal plaques
- Compact driving controls at the edges of the viewport

## Colors

Violet sky fades through rose to peach. Warm peach key light and cool blue fill model the pavers and outdoor exhibits. Harbor beacons cast warm pools beside the road. Turquoise shallows outline the island in the atlas. The driving controls and reading panels carry cream type on dark plum. Roadside plaques use cream names and small brass corner rivets on enamel teal. Amber marks actions, focus and the current campus.

## Typography

Self-hosted Space Grotesk gives campus names, controls and project titles short, distinct silhouettes. DM Sans carries descriptions, dates and directions. Route names sit above a smaller muted topic. Roadside and atlas signs use uppercase names. The reading signboard puts the date above the campus name, role and short first-person account.

## Layout

The scene fills the viewport. The camera follows the van from above at a fixed default azimuth of 45°. During a drive it tracks the van directly. Parking at a destination frames the exhibit. A horizontal mouse drag or two-finger drag orbits the van. Pinching changes the zoom. Route and Full map occupy opposite top corners. The compact driving pad sits at the bottom left at every width. Touch direction keys measure 46px by 44px. At 46rem and below, the project preview stacks below its description. Screen-edge insets leave room for device cutouts.

## Elevation & Depth

Exhibits, trees and plaza lettering cast directional shadows. Mauve fog softens distant geometry in the driving view. A soft shadow lifts the driving controls above the scene. Reading signboards have a brown lower edge and two short posts.

## Shapes

The control housings have rounded corners. Cream driving keys have a darker lower edge that narrows when held. The Inspect marker pairs a tilted cream information tile with a dark teal label in a 44px-high target. Atlas pins are cream diamonds with a dark border.

## Components

- **Exhibits.** Google’s robot waves and shows a live status display. Coursera’s laptop plays a geometry lesson. Amazon’s retro television plays an original surfboard ad. UC San Diego has study steps and an open book, General Atomics a glider test bench, Cardea Bio a sample-handling arm, and Clarity a balance garden with an abacus.
- **Route menu.** A counter shows discovered stops out of seven. Expand Route for the stop list, Next stop and the portfolio links. A ring marks the current stop and filled dots mark earlier discoveries.
- **View switch.** Full map shows the same island from above. Street view returns to the oblique follow camera. Both views share the car’s position. A baked image of the island supplies the fallback map.
- **Atlas pin.** The current diamond turns amber. Uppercase names on dark rectangles appear on hover, focus and selection. On touchscreens every name is visible.
- **Wayfinding.** Planted verges follow the road, with flower beds beside the exhibits. A small arrow and plaque at each exit point toward the next stop and name it. The arrow at the most recently explored stop glows.
- **Ambient motion.** Wind stirs the grasses and pennants, petals drift, the windmill turns and glints move on the stream. The moving exhibits gain speed as the van approaches. Reduced motion holds these effects still.
- **Driving controls.** Up/W drives forward along the van’s nose. Down/S reverses. Left/A and Right/D steer the van’s own wheels. Hold a point on the ground to drive toward it. Holding directly behind the van selects reverse. Tapping the van hops. B or left Ctrl brakes and Space hops. Reduced motion hides Hop and makes guided trips immediate.
- **Campus note.** The sign shows E to inspect on keyboards and Tap to inspect on touchscreens. Activate it to open a short reading panel. The dark two-post signboard stays within the viewport. Amazon’s signboard includes a second dated entry for the 2023 Alexa internship.
- **Project and contact.** Centered in-game panels hold the project showcase and contact links. A selected preview tab uses an amber underline. Each screenshot links to its full image.

**The Proximity Rule.** Approaching a stop reveals its information marker. Opening the note takes a separate action.

## Do's and Don'ts

- **Do** put navigation and driving controls at the edges so the road ahead stays visible.
- **Do** keep the route and atlas available to visitors who want to go straight to a stop.
- **Don't** open the career note automatically on arrival.
