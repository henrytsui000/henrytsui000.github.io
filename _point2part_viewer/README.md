Source of the interactive Point2Part thumbnail (Jekyll ignores this folder).

- `export_room.py`: see its docstring. It reuses the film's scene setup (`point2part_cover_final/render_cover.py`).
- `viewer.js`: in an empty folder `npm i three@0.170.0 esbuild@0.24.0`, copy `viewer.js` there, then
  `npx esbuild viewer.js --bundle --minify --format=esm --outfile=point2part_viewer.min.js` and copy the result to `assets/libs/point2part/` (jekyll-minifier skips `assets/libs`).
- `assets/libs/draco/` comes from `three/examples/jsm/libs/draco/gltf/`.
