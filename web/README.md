# Human Atlas web application

Serve `dist/` with a static HTTP server. From this directory run:

```sh
python3 -m http.server 8766 --bind 127.0.0.1 --directory dist
```

The runtime, reference assets and generated educational data are included. The interface supports Persian and English. See the [main README](../README.md), [build guide](../docs/BUILDING.md), [architecture](../docs/ARCHITECTURE.md) and [asset licensing](../docs/THIRD_PARTY.md).

Validation commands are in `package.json`. Content-generation inputs and original eye references are under `scripts/`; the current generated result is under `dist/`. The archived `quest-app/` is the earlier hosted WebXR shell, separate from the current native Unity Quest app.
