"""Generate placeholder tab bar icons for the WeChat Mini Program.

Run: python scripts/generate_icons.py

Requires: pip install Pillow
"""

from pathlib import Path

try:
    from PIL import Image, ImageDraw
except ImportError:
    print("Pillow not installed. Run: pip install Pillow")
    print("Then re-run this script.")
    exit(1)

ICONS_DIR = Path(__file__).resolve().parent.parent / "apps" / "wechat-miniapp" / "assets" / "icons"
ICONS_DIR.mkdir(parents=True, exist_ok=True)

SIZE = 48
GRAY = (107, 114, 128)    # #6B7280 inactive
GOLD = (191, 164, 106)    # #BFA46A active


def draw_icon(name, stroke_color):
    """Draw a simple icon and save as PNG."""
    img = Image.new("RGBA", (SIZE, SIZE), (255, 255, 255, 0))
    draw = ImageDraw.Draw(img)

    if "home" in name:
        # Simple house shape
        pts = [(24, 8), (8, 24), (16, 24), (16, 40), (32, 40), (32, 24), (40, 24)]
        draw.polygon(pts, outline=stroke_color, width=2)
        # Door
        draw.rectangle([20, 28, 28, 40], outline=stroke_color, width=2)

    elif "reports" in name:
        # Simple document shape
        draw.rectangle([12, 6, 36, 42], outline=stroke_color, width=2)
        draw.line([(18, 16), (30, 16)], fill=stroke_color, width=2)
        draw.line([(18, 24), (30, 24)], fill=stroke_color, width=2)
        draw.line([(18, 32), (24, 32)], fill=stroke_color, width=2)

    elif "profile" in name:
        # Simple person shape
        draw.ellipse([16, 6, 32, 22], outline=stroke_color, width=2)
        draw.ellipse([8, 26, 40, 44], outline=stroke_color, width=2)

    # Save
    img.save(str(ICONS_DIR / f"{name}.png"))


# Generate all 6 icons
icons = [
    ("home", GRAY),
    ("home-active", GOLD),
    ("reports", GRAY),
    ("reports-active", GOLD),
    ("profile", GRAY),
    ("profile-active", GOLD),
]

for name, color in icons:
    draw_icon(name, color)
    print(f"Generated: {name}.png")

print(f"\nIcons saved to: {ICONS_DIR}")
