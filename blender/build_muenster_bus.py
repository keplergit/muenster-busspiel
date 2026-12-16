"""
Blender Starter-Skript: Erzeugt einen Stadtwerke-Münster eCitaro E-Bus (Stadtwerke-Blau + weiße LED + Pantograph) als .glb
Anwendung:
  1. In Blender öffnen (Scripting-Tab) und ausführen, ODER per Terminal:
     blender --background --python blender/build_muenster_bus.py
  2. Exportiert automatisch nach public/models/bus-ebus.glb
  3. Das Busspiel lädt public/models/bus-ebus.glb in der 3D-Ansicht automatisch!
"""

import os
import math
import bpy

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def make_mat(name, rgba, roughness=0.32, metallic=0.15):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat

def add_box(name, size, loc, mat, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size[0], size[1], size[2])
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = bevel
        mod.segments = 4
        bpy.ops.object.modifier_apply(modifier="Bevel")
    obj.data.materials.append(mat)
    return obj

def build_bus():
    clear_scene()

    # Authentic Stadtwerke Münster Blue eCitaro palette
    mat_sw_blue = make_mat("SW_Blue", (0.0, 0.36, 0.66, 1.0), roughness=0.25, metallic=0.2)
    mat_white = make_mat("SW_White", (0.95, 0.97, 0.99, 1.0), roughness=0.35, metallic=0.08)
    mat_green = make_mat("SW_EBus_Green", (0.13, 0.77, 0.37, 1.0), roughness=0.35, metallic=0.1)
    mat_mask = make_mat("eCitaro_DarkMask", (0.07, 0.09, 0.14, 1.0), roughness=0.3, metallic=0.25)
    mat_glass = make_mat("TintedGlass", (0.12, 0.23, 0.38, 1.0), roughness=0.08, metallic=0.55)
    mat_led_white = make_mat("LED_White", (1.0, 1.0, 1.0, 1.0), roughness=0.1, metallic=0.0)
    mat_tire = make_mat("Tire", (0.1, 0.1, 0.11, 1.0), roughness=0.88, metallic=0.0)
    mat_rim = make_mat("AlloyRim", (0.85, 0.88, 0.92, 1.0), roughness=0.22, metallic=0.75)

    # Lower Stadtwerke Blue body + continuous dark upper window band
    add_box("LowerBody", (2.56, 9.2, 1.24), (0, 0, 1.06), mat_sw_blue, bevel=0.12)
    add_box("WhiteStripe", (2.6, 9.16, 0.14), (0, 0, 0.88), mat_white, bevel=0.02)
    add_box("GreenAccent", (2.6, 9.16, 0.08), (0, 0, 0.74), mat_green, bevel=0.01)
    add_box("UpperWindowBand", (2.54, 9.12, 1.24), (0, 0, 2.26), mat_mask, bevel=0.08)
    add_box("SideGlass", (2.58, 8.2, 1.02), (0, 0, 2.26), mat_glass, bevel=0.03)
    add_box("FrontGlass", (2.36, 0.12, 1.35), (0, -4.58, 2.15), mat_glass, bevel=0.02)
    add_box("RoofCap", (2.44, 9.0, 0.22), (0, 0, 2.96), mat_white, bevel=0.08)

    # White LED Destination Display (modern Stadtwerke Münster standard)
    add_box("LED_White_Display", (1.85, 0.1, 0.32), (0, -4.61, 2.74), mat_led_white)

    # Roof battery fairing + Pantograph
    add_box("RoofBatteryPack", (2.05, 7.2, 0.34), (0, 0.3, 3.22), mat_white, bevel=0.09)
    add_box("RoofBatteryGreen", (2.08, 7.1, 0.09), (0, 0.3, 3.12), mat_green)
    add_box("PantographBase", (0.9, 0.9, 0.12), (0, -2.4, 3.44), mat_mask)
    add_box("PantographBar", (0.7, 0.12, 0.07), (0, -2.4, 3.62), mat_rim)

    # Wheels
    for wy in (-2.85, 2.8):
        for wx in (-1.26, 1.26):
            bpy.ops.mesh.primitive_cylinder_add(
                vertices=28, radius=0.52, depth=0.34,
                location=(wx, wy, 0.52),
                rotation=(0, math.pi / 2, 0)
            )
            wheel = bpy.context.active_object
            wheel.name = f"Wheel_{wx}_{wy}"
            wheel.data.materials.append(mat_tire)

            bpy.ops.mesh.primitive_cylinder_add(
                vertices=18, radius=0.28, depth=0.36,
                location=(wx, wy, 0.52),
                rotation=(0, math.pi / 2, 0)
            )
            rim = bpy.context.active_object
            rim.data.materials.append(mat_rim)

    out_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models"))
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, "bus-ebus.glb")
    bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB", export_yup=True)
    print(f"Exportiert: {out_path}")

if __name__ == "__main__":
    build_bus()
