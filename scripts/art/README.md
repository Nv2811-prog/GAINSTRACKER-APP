# The picture studio (free, no image service)

Every picture on the wall (`assets/art/tile-*.jpg`, art set 4) is a small Blender scene: one object, dark floor, warm key light, teal rim.

1. **Blender 4.5** (blender.org). It runs from the command line, nothing has to be installed in the project.
2. **Models:** glTF (1k) from polyhaven.com, licence CC0, one folder per model: `PH/<model>/<model>.gltf` with its textures. The names each scene needs are the first argument of `ph(...)` in `tiles.py`.
3. **Render:**

       FIG=figure.png blender -b --factory-startup -P scripts/art/studio.py -- PH OUT 480 128 weight,scan

   `OUT/<scene>.png`, 480 px, 128 samples, about 30 seconds each. `FIG` (the app's grey figure on black) is only needed by `digital` and `future`.
4. **Grade and shrink** to the app's look (deeper blacks, a little more colour, a vignette) as JPEG, 360x360:

       node scripts/art/export.mjs assets/art list.json      # [["OUT/weight.png","tile-weight.jpg",360,360,{}]]

A new scene is one function in `tiles.py`. Put the subject in the upper two thirds: the name of the feature covers the rest.
