# Contributing

This repository is currently private and maintained by its owner. Keep source edits focused and preserve the existing anatomical reference IDs, source notices and Unity `.meta` GUIDs.

1. Create a branch for the change.
2. Edit the appropriate application under `web/` or `unity/`.
3. Run `python3 scripts/verify-repository.py` and the relevant web/native validation commands in [docs/BUILDING.md](docs/BUILDING.md).
4. Include what changed, why, how it was checked and any remaining hardware/visual uncertainty in the pull request.

For anatomical changes, distinguish reference mesh data from authored educational schematics. Cite primary sources in the content dataset, preserve anatomical side registration, and do not claim new microscopic resolution from camera zoom or generated surface noise. Add/update tests when behavior, geometry registration or coverage changes.

Do not commit Unity caches, SDKs, APKs, archives, private signing keys, passwords, deployment tokens, user notes, live classroom codes or build logs. Distributions belong in Releases. Restore original signing material locally when updating an existing signed app.

Native Quest changes should eventually receive physical-device checks for controller picking/grab, floor origin, world anchoring, readability, frame rate and reconnect/blank behavior. Record hardware observations separately from renderer-stub and Editor checks.
