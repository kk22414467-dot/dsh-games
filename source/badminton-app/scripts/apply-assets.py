#!/usr/bin/env python3
"""Apply generated artwork to the Android and iOS Capacitor projects."""
from PIL import Image
import importlib.util
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
spec = importlib.util.spec_from_file_location("artwork", os.path.join(HERE, "make-assets.py"))
art = importlib.util.module_from_spec(spec)
spec.loader.exec_module(art)

ANDROID_RES = os.path.join(ROOT, "android/app/src/main/res")
IOS_ICON = os.path.join(ROOT, "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png")
IOS_SPLASH_DIR = os.path.join(ROOT, "ios/App/App/Assets.xcassets/Splash.imageset")

icon = art.full_icon().convert("RGB")
round_icon = art.round_icon()
foreground = art.foreground_icon()

densities = {
    "mdpi": (48, 108),
    "hdpi": (72, 162),
    "xhdpi": (96, 216),
    "xxhdpi": (144, 324),
    "xxxhdpi": (192, 432),
}
for density, (launcher, fg) in densities.items():
    folder = os.path.join(ANDROID_RES, "mipmap-" + density)
    icon.resize((launcher, launcher), Image.LANCZOS).save(os.path.join(folder, "ic_launcher.png"))
    round_icon.resize((launcher, launcher), Image.LANCZOS).save(os.path.join(folder, "ic_launcher_round.png"))
    foreground.resize((fg, fg), Image.LANCZOS).save(os.path.join(folder, "ic_launcher_foreground.png"))

bg_xml = os.path.join(ANDROID_RES, "values/ic_launcher_background.xml")
with open(bg_xml, "w", encoding="utf-8") as f:
    f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#07231B</color>\n</resources>\n')

splash_targets = {
    "drawable-port-mdpi": (320, 480),
    "drawable-port-hdpi": (480, 800),
    "drawable-port-xhdpi": (720, 1280),
    "drawable-port-xxhdpi": (960, 1600),
    "drawable-port-xxxhdpi": (1280, 1920),
    "drawable-land-mdpi": (480, 320),
    "drawable-land-hdpi": (800, 480),
    "drawable-land-xhdpi": (1280, 720),
    "drawable-land-xxhdpi": (1600, 960),
    "drawable-land-xxxhdpi": (1920, 1280),
    "drawable": (480, 320),
}
for folder, (w, h) in splash_targets.items():
    art.make_splash(w, h).convert("RGB").save(os.path.join(ANDROID_RES, folder, "splash.png"))

icon.save(IOS_ICON)
ios_splash = art.make_splash(2732, 2732).convert("RGB")
for name in ("splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"):
    ios_splash.save(os.path.join(IOS_SPLASH_DIR, name))

print("applied Android + iOS artwork")
