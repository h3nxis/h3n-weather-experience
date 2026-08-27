# H3N Weather Experience

An immersive weather interface that turns live forecast data into a responsive 3D atmosphere. Conditions do more than change an icon: they drive lighting, fog, cloud density, precipitation, celestial elements, and camera movement in a persistent Three.js scene.

This repository is also a case study in disciplined AI-assisted engineering. The project was developed through scoped agent work, explicit constraints, iterative review, integration, and production-build verification—not a single-pass prompt-to-code workflow.

## Highlights

- Live current, hourly, and seven-day forecasts from Open-Meteo
- City search, reverse geocoding, recent locations, and geolocation support
- Weather-driven Three.js art direction for clear, cloudy, foggy, rainy, stormy, snowy, and night conditions
- Smooth transitions between conditions instead of scene replacement
- Scroll-linked storytelling across five forecast stages
- Celsius/Fahrenheit switching and local persistence
- Reduced-motion support and careful WebGL resource cleanup
- No API key required

## Engineering approach

The application separates data access, weather interpretation, React UI, navigation state, and the WebGL scene. A single persistent `WeatherScene` instance owns rendering and resource lifecycles while React passes it high-level state changes. Visual values are treated as interpolation targets, allowing the render loop to crossfade weather conditions without UI-driven frame churn.

```text
Open-Meteo APIs
      |
      v
data normalization -> React state -> UI forecast stages
                           |
                           v
                    scene condition model
                           |
                           v
             persistent Three.js render loop
```

## AI-agent collaboration

AI agents were used as engineering collaborators with bounded responsibilities, not as an unattended code generator. The workflow emphasized:

1. Translating the product direction into explicit experience, architecture, and performance constraints.
2. Decomposing work into data, UI, WebGL, interaction, and review tracks.
3. Keeping integration decisions and acceptance criteria under human control.
4. Reviewing generated code against the actual repository rather than accepting conversational output.
5. Running production builds, investigating warnings, fixing root causes, and repeating verification before release.

The detailed workflow, review gates, and lessons learned are documented in [docs/AI_COLLABORATION.md](docs/AI_COLLABORATION.md).

## Stack

- React 18
- Three.js
- Vite 5
- Open-Meteo Forecast and Geocoding APIs
- BigDataCloud reverse geocoding

## Run locally

```bash
npm install
npm run dev
```

Create a production build with:

```bash
npm run build
npm run preview
```

## Repository map

```text
src/
├── components/       Forecast stages and navigation
├── hooks/            Scene lifecycle and scroll-stage behavior
├── three/            Renderer, weather presets, particles, textures
├── api.js             External API boundary and normalization
├── weatherCodes.js    Weather-code interpretation
├── App.jsx            Application orchestration
└── styles.css         Responsive visual system
```

## Verification

The checked-in source is verified with a clean Vite production build. Generated output, dependencies, local archives, environment files, and editor artifacts are intentionally excluded from Git.

