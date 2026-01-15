# 260115_APP1

Parametric tower generator that stacks floor slabs with gradient-driven twist, scale, and color controls, rendered in a local Three.js scene.

## Features
- Instanced slab geometry for fast stacked floors
- Gradient controls for twist and scale with min/max values
- Bottom-to-top color gradient across the tower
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
- Twist min/max + gradient: rotation range with easing
- Scale min/max + gradient: size range with easing
- Color bottom/top: gradient endpoints
