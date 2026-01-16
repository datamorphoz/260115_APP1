# 260115_APP1

Parametric tower generator that stacks floor slabs with gradient-driven rotation, scale, and color controls, rendered in a local Three.js scene.

## Features
- Polygonal floor slabs with adjustable sides
- Gradient controls for rotation and scale with min/max values
- Optional curve editor mapping for rotation and scale gradients
- Bottom-to-top color gradient across the tower
- Scene controls for background, lighting, grid, and shadows
- Local Vite dev server with lil-gui slider UI

## Getting Started
1. Install dependencies: `npm install`
2. Start the dev server: `npm run dev`
3. Open the local URL shown in the terminal.

## Controls
- Floors: number of slabs
- Total height: overall tower height
- Base size: slab width/depth
- Slab thickness: height of each slab
- Rotation min/max + gradient: rotation range with easing
- Enable rotation curve: open the curve editor and drive rotation by Bezier mapping
- Scale min/max + gradient: size range with easing
- Enable scale curve: open the curve editor and drive scale by Bezier mapping
- Color bottom/top: gradient endpoints
- Floor sides: polygon sides for slabs
- Background color: scene clear color
- Shadows: enable/disable shadow casting

## Deployment
Build locally:
1. Install dependencies: `npm install`
2. Build: `npm run build`

Deploy to GitHub Pages (gh-pages branch):
1. Ensure the build outputs relative paths (Vite base set to `./`).
2. Commit the `dist` contents to the `gh-pages` branch.
3. In GitHub repo settings, enable Pages from `gh-pages` branch root.

Live demo: https://datamorphoz.github.io/260115_APP1/
