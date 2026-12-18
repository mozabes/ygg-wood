# ygg-wood

Everything comes from one list of boards (`Part` in `src/engine/types.ts`). A project builds that
list from its sliders; the 3D view, cut list, sheets, drawings and shopping list only read it.

- `src/engine/`: no React and no knowledge of any one project. `pieces.ts` has the reusable pieces
  (cabinet box, drawer, front, base frame), `sheets.ts` lays boards on plywood.
- `src/projects/`: one file per build, listed in `index.ts`. New builds
  reuse `pieces.ts`; add a new piece there if a second build would want it.
- Inches. x from the left wall, y up from the floor, z out from the back wall. Round cut sizes down
  with `r16`; show them with `inches`.
- Built for a Kreg pocket-hole jig: 1 1/4" screws in 3/4" plywood, 1" in 1/2".
- `npm test` tries every project with its sliders moved and fails if two boards overlap. Boards that
  sit in a groove are marked `seated`.
- Prices in the code are guesses. The user's own prices and slider changes live in localStorage.
- Links ygg-ui as a folder at `../ygg-ui`; build it first (`yarn build`).
- Live at https://ygg-wood.mikeobrien.io/ (GitHub Pages, `.github/workflows/pages.yml`, on every push to main).
