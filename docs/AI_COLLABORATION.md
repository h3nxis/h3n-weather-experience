# AI Collaboration Case Study

## Goal

Build a portfolio-quality weather product whose interface and 3D world respond coherently to real data, while using AI agents in a controlled engineering process.

## Operating model

The work was divided by concern rather than handed to one agent as a vague end-to-end request:

| Workstream | Responsibility | Integration gate |
| --- | --- | --- |
| Product direction | Interaction model, visual tone, acceptance criteria | Each visual behavior had to map to a real weather state |
| Data layer | Forecast queries, search, reverse geocoding, normalization | No secret keys; failures return usable UI states |
| React UI | State ownership, forecast stages, persistence, accessibility | Components consume normalized data and avoid render-loop work |
| WebGL scene | Presets, particles, lighting, transitions, disposal | One scene lifecycle; smooth interpolation; resources released |
| Review and QA | Build output, warnings, edge cases, repository hygiene | Issues fixed before the public commit |

## Prompting and review strategy

Requests were framed with repository context, ownership boundaries, invariants, and a verification target. Useful agent output was treated as a candidate implementation: it still had to fit the existing architecture, survive integration, and pass an actual production build.

Important constraints included:

- Keep Three.js animation outside React's render cycle.
- Preserve a single scene across boot, entrance, and live states.
- Translate weather codes into a small, testable set of visual themes.
- Interpolate visual state so city and condition changes do not snap.
- Respect reduced-motion preferences.
- Dispose textures, materials, geometries, listeners, and animation frames.
- Keep credentials and generated artifacts out of version control.

## Verification loop

```text
scope -> implement -> inspect diff -> build -> investigate warnings -> fix -> rebuild
```

One concrete example: the release build exposed mutation of variables declared with `const` inside rain-particle simulation. The issue was traced to the exact render-loop branch, corrected by narrowing mutable and immutable bindings, and verified with a second build. This is the kind of repository-level feedback loop that separates assisted engineering from accepting a generated answer at face value.

## Human ownership

The human developer remained responsible for product intent, tradeoffs, final integration, and what was accepted into the repository. Agents accelerated exploration and implementation, but did not replace engineering judgment or verification.

## What this demonstrates

- Task decomposition across specialized concerns
- Context-rich prompting with constraints and acceptance criteria
- Critical review of generated code
- Integration across React state and an imperative WebGL runtime
- Iteration based on tool output rather than conversational confidence
- Release hygiene: secret scanning, ignore rules, reproducible builds, and focused commits

