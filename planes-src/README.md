# The planes

This folder makes every plane in the hangar. The app never loads it. `build.sh` turns a plane's recipe into:

- `../planes/ID.bin`: her 3D model, her paint and her five parts. Phones download one as they earn the plane.
- `../sides.bin`: every plane side on, for the small pictures. It comes with the app.
- `../tops.bin`: every plane from above, for the map on the Which way screen. `tops.js` makes it from the models, and it comes with the app too.
- `blend/ID.blend`: the finished plane with her parts, to open in Blender.

Most of the planes started as free models from [FlightGear](https://www.flightgear.org/). `../LICENSES.txt` says who made each one, and `COPYING-2.txt` and `COPYING-3.txt` are the licences. Anything made from them has to be shared on the same terms, so only use a model whose licence allows that, and add its makers to `../LICENSES.txt`.

## Changing a plane

You need Python 3.13 and `pip install bpy numpy scipy pillow OpenEXR`. That's Blender without its windows.

1. `python get.py` fetches the originals into `get/`, about 200 MB. `python get.py dhc2` fetches one folder of them.
2. Change her recipe in `recipes.py`.
3. `python make.py ID` builds her in a few seconds, with pictures in `work/look/ID.jpg`. `python view.py out.png ID:40:10:eptch` looks closer: which way round, how high, and the parts to fit.
4. `./build.sh ID` does the lot and puts her in the app. It takes about a minute.
5. Run the checks in `../CLAUDE.md`, and look at her in the hangar at both sizes.

## Adding one

1. Add her to `../fleet.js` first. Her id there is her name here too.
2. Find a free model and put its files in `files.txt`, or build her from the maker's sizes, like `R['airvan']`. If the shape isn't quite hers, say so in `SHAPE` in `../fleet.js`.
3. Write her recipe, add her id to `ids.txt`, then build her.

Have photos or a three-view drawing beside you. People learn what these planes look like from this, so get the wing, the tail, the engines, the wheels and the number of blades right.

## What's in a recipe

| Key | What it is |
| --- | --- |
| `src` | The original files, `.ac` from FlightGear or a Flightradar24 name |
| `make` | Builds her from sizes instead |
| `drop`, `only`, `keep` | Which pieces of the original to leave out or use |
| `roles`, `sort` | What each piece is: `fus`, `wing`, `tail`, `fin`, `eng`, `prop`, `gear`, `wheel`, `glass` |
| `own`, `paint` | Her own two colours, and where they go. Paint from the shop goes in the same places |
| `parts` | Her five parts, made to fit her |
| `hubs`, `blades` | Where new propellers go, and how many blades they have |
| `gap` | Raise it if faces go missing where two skins nearly touch |

## What each file does

`make.py` puts a plane together, with `kit.py` for shapes, `parts.py` for parts, `paint.py` for paint, and `ac3d.py` and `gltf1.py` to read the originals. `pics.py` draws her side on, `pack.py` squashes her for phones and `keep.py` saves the Blender file. `psheet.py` lines up her side views to compare.
