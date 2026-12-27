"""Keeps a plane for Blender. python keep.py ID ... puts work/ID.blend in blend/, with her paint inside the file."""
import bpy,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))+'/';os.makedirs(HERE+'blend',exist_ok=True)
for ID in sys.argv[1:]:
    bpy.ops.wm.open_mainfile(filepath=f'{HERE}work/{ID}.blend')
    for _ in range(3):bpy.data.orphans_purge(do_recursive=True)
    for i in bpy.data.images:
        if i.source=='FILE' and not i.packed_file:i.filepath=bpy.path.abspath(i.filepath);i.pack();i.filepath='//'+os.path.basename(i.filepath)
    f=f'{HERE}blend/{ID}.blend';bpy.ops.wm.save_as_mainfile(filepath=f,compress=True,relative_remap=False);[os.remove(f+'1') for _ in[0] if os.path.exists(f+'1')];print(ID,round(os.path.getsize(f)/1024),'KB')
