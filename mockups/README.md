# Plane mock-ups

Five ways the planes could look, made for the owner to choose from. Nothing here is loaded by the app, so keep it out of `FILES` in `sw.js`.

`models/` has the three planes as Blender files. `page/` is the page for choosing. Serve that folder and open it.

## How a plane is made

Each step takes a work folder that holds the downloaded models. The scripts need Blender's Python package (`bpy` 5.3), Pillow, NumPy, SciPy, OpenEXR and fontTools.

1. Download the plane from FlightGear into `WORK/fg/dl/`.
2. `python tex.py WORK` paints it.
3. `node parts.js > WORK/parts.json` makes the parts that bolt on. The shapes are ours, built with `kit.js`.
4. `python build.py PLANE WORK` puts it together in Blender. Each part is its own object, with the letter the app uses for it (`e`, `p`, `t`, `c` or `h`).
5. `python glb.py PLANE WORK` saves the live 3D version, and `gltfpack -si 0.6 -kn -km` shrinks it. The page reads it as text from `PLANE-model.json`, because its host won't serve a `.glb`.
6. `python shoot.py PLANE LOOK WORK SETS` takes the pictures, and `python ink.py WORK page PLANE` turns them into drawings.

## Whose work it is

The three base planes are from [FlightGear](https://www.flightgear.org/) and stay under the GNU General Public License, version 2, which is in `COPYING`. That covers the changed models and the pictures made from them too.

| Plane | Made by | Original |
| --- | --- | --- |
| Cessna 172 | The FlightGear c172p team | [c172p](https://sourceforge.net/p/flightgear/fgdata/ci/next/tree/Aircraft/c172p/) |
| Spitfire Mk IX | Detlef Faber | [FGAddon Spitfire](https://sourceforge.net/p/flightgear/fgaddon/HEAD/tree/trunk/Aircraft/) |
| Boeing 737-800 | Innis Cunningham, for FlightGear's 737NG | [FGAddon 737NG](https://sourceforge.net/p/flightgear/fgaddon/HEAD/tree/trunk/Aircraft/) |

What we changed in December 2026: repainted the Cessna and the 737, posed all three on the ground, made the added parts, and simplified the shapes.

`page/three.min.js` and `page/GLTFLoader.js` are three.js r128, under the MIT licence.
