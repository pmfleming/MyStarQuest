# Day/night explorer

The clock, scene manager, map texture renderer, and their calculations live together here. Pages consume `useDayNightExplorerModel`, `Clock`, and `SpinningPlanet`. Weather accepts the selected city through its own `WeatherCity` contract, without importing this feature. General solar and season calculations remain in `src/lib`.

- `useExplorerClock` owns the timer, pointer listeners, and pending drag frame. `commitExplorerTime` normalizes and commits adjustments, synchronization, and dragging. Pointer release flushes the final queued position before committing.
- `useExplorerSession` owns saved exploration state, restoration, city/date transitions and the nightly location reset. Every city transition synchronizes the date and clock through the same instant conversion. `useDayNightExplorerModel` combines this session with agenda imagery and scene projection.
- `useSolarSystem3D` owns one `SolarSystem3DManager` per mounted canvas. The manager owns its animation frame, visibility listener, intersection observer, renderer, geometries, materials, and GPU textures. Disposal is idempotent and subsequent updates are ignored.
- `earthTextureCache` shares the current theme's decoded map across visits. The scene manager discards late results after a theme switch or unmount. Run `node scripts/bake-earth-texture.mjs` to rebuild both textures from the original land outlines and the illustrated terrain tiles in `scripts/data/terrain-*.webp`. The renderer it uses (`scripts/earthTexture/`) only runs at bake time, so it lives beside the script rather than in the app.

Regression coverage: `TimeExplorerReset.test.tsx`, `TimeExplorerWeather.test.tsx`, `dayNightPerformance.test.tsx`, `SolarSystem3DManager.test.ts`, `earthTextureCache.test.ts`, and `disposeSceneObject.test.ts`.
