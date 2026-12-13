"""Layered swimming cycle for the two Who Am I ability illustrations."""

from math import cos, sin, tau

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_closing, binary_fill_holes, distance_transform_edt, label


# Both source illustrations are square. Use a common 600-unit stage so that
# the joints, contact points and wave fronts can be specified in artwork space.
SIDE = 600
Y, X = np.mgrid[:SIDE, :SIDE]


def cut(image, mask):
    part = image.copy()
    part.putalpha(Image.fromarray(np.where(mask, image.getchannel("A"), 0).astype("uint8")))
    return part


def outline(points):
    mask = Image.new("L", (SIDE, SIDE))
    ImageDraw.Draw(mask).polygon(points, fill=255)
    return np.asarray(mask) > 0


def separate(image, mighty):
    # Keep the blue hood details and the bear's eyes with the head. Pick up
    # white foam surrounded by blue and discard isolated spray from the body.
    r, g, b, a = np.asarray(image, dtype=np.int16).transpose(2, 0, 1)
    water = (b - r > 28) & (g - r > 9) & (a > 8)
    if mighty:
        water &= (Y > 365) | (X < 160) | (X > 488)
    else:
        water &= (Y > 365) | (X < 220) | (X > 475)
    water = binary_fill_holes(binary_closing(water, iterations=2))
    regions, _ = label((a > 65) & ~water)
    figure = regions == regions[250, 300]
    water = (a > 0) & ~figure & water
    # Fill the little holes left by foam on the paws before moving them.
    # Keep the original blue flecks on the water layer.
    filled = binary_fill_holes(binary_closing(figure, iterations=7)) | figure
    _, nearest = distance_transform_edt(~figure, return_indices=True)
    character = Image.fromarray(np.asarray(image)[tuple(nearest)])
    figure = filled
    if mighty:
        near = outline([(223, 447), (287, 416), (323, 401), (350, 421),
                        (347, 477), (274, 526), (226, 513)])
        far = outline([(406, 367), (493, 313), (553, 301), (565, 394),
                       (482, 369), (428, 400)])
        feet = []
    else:
        near = outline([(200, 409), (205, 356), (216, 330), (236, 321),
                        (278, 349), (296, 384), (353, 429), (330, 490), (254, 473)])
        far = outline([(388, 371), (445, 349), (532, 345), (550, 427),
                       (473, 439), (415, 406), (380, 404)])
        feet = [
            outline([(116, 178), (214, 188), (215, 287), (154, 306), (127, 235)]),
            outline([(43, 230), (124, 249), (165, 312), (130, 365), (60, 332)]),
        ]
    # Overlap the joints to avoid opening seams as the paws swing.
    torso = figure & ~(near | far)
    if mighty:
        torso |= figure & (Y < 430) & (X < 448)
    else:
        torso &= (X > 135) & ((X > 216) | (Y > 300))
        torso |= figure & (Y < 394) & (X > 216) & (X < 440)
    limbs = [cut(character, figure & m) for m in [near, far, *feet]]
    if mighty:
        # The illustration ends halfway down the submerged mitten. Complete
        # its rounded tip with the colour sampled from just below the cuff.
        tip = Image.new("RGBA", image.size)
        ImageDraw.Draw(tip).ellipse((251, 458, 320, 516), character.getpixel((289, 473)))
        tip.alpha_composite(limbs[0])
        limbs[0] = tip
    # The source pixels are slightly translucent even inside the face. Keep
    # the exact RGBA values there when a paw passes behind the cheek.
    face = Image.new("L", image.size)
    bounds = (200, 185, 468, 398) if mighty else (235, 169, 455, 364)
    ImageDraw.Draw(face).ellipse(bounds, fill=255)
    torso |= figure & (np.asarray(face) > 0)
    return cut(character, torso), limbs, cut(image, water), face


def turn(sprite, pivot, degrees):
    return sprite.rotate(degrees, Image.Resampling.BICUBIC, center=pivot)


def stroke(body, limbs, face, phase, mighty):
    # Recover one arm in the air as the other pulls below the surface.
    reach = sin(phase)
    lift = cos(phase)
    near, far, *feet = limbs
    swimmer = Image.new("RGBA", body.size)
    if feet:
        swimmer.alpha_composite(turn(feet[0], (182, 288), 15 * sin(phase * 2)))
        swimmer.alpha_composite(turn(feet[1], (139, 333), -18 * sin(phase * 2)))
    swimmer.alpha_composite(turn(far, (425, 381) if mighty else (415, 382), 35 * lift))
    swimmer.alpha_composite(body)
    angle = -10 - 39 * reach if mighty else -31 - 48 * reach
    arm = turn(near, (320, 427) if mighty else (252, 358), angle)
    swimmer.alpha_composite(arm, (0, round(12 * lift)))
    swimmer.paste(body, mask=face)
    # Rise to breathe between strokes. Keep the face and accessories rigid.
    roll = 4 * sin(phase - 0.6)
    swimmer = turn(swimmer, (310, 338), roll)
    swimmer = swimmer.resize((540, 540), Image.Resampling.LANCZOS)
    return swimmer, (round(30 + 9 * reach), round(21 + 10 * cos(2 * phase - 0.5)))


def surface(phase, level):
    # A shallow transparent pool with an elliptical wake spreading outwards.
    depth = Y - level
    radius = np.hypot((X - 300) / 298, depth / 108)
    wave = np.sin(radius * 28 - 2 * phase + np.cos(X / 49 + phase))
    edge = np.clip((1 - radius + 0.016 * wave) * 8, 0, 1)
    # A swell behind the far shoulder joins the lifted spray to the pool.
    height = 152 + 12 * sin(phase)
    swell = np.hypot((X - 447) / 94, depth / height)
    edge = np.maximum(edge, (depth < 0) * np.clip((1 - swell + 0.03 * wave) * 6, 0, 1))
    light = 1 - np.exp(-radius**2 * 2) + 0.25 * np.maximum(wave, 0)**5
    rgba = np.stack((35 + 116 * light, 164 + 67 * light, 224 + 29 * light, edge * 230), axis=-1)
    return Image.fromarray(np.clip(rgba, 0, 255).astype("uint8"))


def immerse(scene, swimmer, position, level, phase, mighty):
    # The moving waterline crosses the hands. Fade submerged pixels into the
    # pool, and put a thin broken band of reflected light along the crest.
    x, y = position
    cols = np.arange(swimmer.width)
    crest = level - 51 + 42 * np.exp(-((cols - 205) / 67)**2)
    if mighty:
        # Leave the star on the chest above water on the upstroke.
        crest += 18 * np.exp(-((cols - 350) / 54)**2)
        crest -= 20 * np.exp(-((cols - 456) / 51)**2)
    else:
        crest -= 12 * np.exp(-((cols - 403) / 61)**2)
    crest += 6 * np.sin(cols / 29 - 2 * phase) + 3 * np.sin(cols / 11 - 3 * phase)
    depth = np.arange(swimmer.height)[:, None] + y - crest
    alpha = np.asarray(swimmer.getchannel("A"))
    visible = np.clip(1 - depth / 32, 0, 1)
    swimmer.putalpha(Image.fromarray((alpha * visible).astype("uint8")))
    scene.alpha_composite(swimmer, position)
    # A translucent band of water in front of the chest joins the spray at
    # both sides. Several ripples travel down its face at different speeds.
    foam = np.exp(-((depth - 2) / 2.4)**2)
    gleam = np.cos(cols / 15 - 3 * phase) * .5 + .5
    ripple = np.sin(depth / 6 + np.sin(cols / 19 + phase) - 2 * phase)
    highlights = foam * (.7 + .25 * gleam) + .26 * np.maximum(ripple, 0)**6
    wet = np.clip(depth / 14, 0, 1) * np.clip(1 - depth / 115, 0, 1)
    edge = np.clip(np.minimum(cols - 33, 508 - cols) / 45, 0, 1)
    band = np.stack((15 + 212 * highlights, 175 + 78 * highlights,
                     238 + 17 * highlights, 255 * np.maximum(foam, wet) * edge), axis=-1)
    scene.alpha_composite(Image.fromarray(band.clip(0, 255).astype("uint8")), position)


def splash(scene, x, y, direction, age):
    if age >= 0.43:
        return
    t = age / 0.43
    draw = ImageDraw.Draw(scene)
    # Each drop starts at the paw, follows an arc, then breaks into a ripple.
    for i, (distance, height, size) in enumerate([(83, 58, 7), (52, 83, 5), (30, 43, 6), (98, 31, 4)]):
        u = min(1, t * (1 + i * 0.07))
        cx = x + direction * u * distance
        cy = y - 4 * height * u * (1 - u)
        r = size * sin(u * tau / 2)
        if r > 1:
            draw.ellipse((cx-r, cy-r*1.25, cx+r, cy+r*1.25), "#38c7fa", "#baffff", 1)
            draw.ellipse((cx-r*.65, cy-r*.8, cx, cy-r*.2), "white")
    w = 12 + 80 * t
    draw.arc((x-w, y-w*.22, x+w, y+w*.22), 6, 168, "#edffff", max(1, round(5 * (1-t))))


def swim_frames(image, swimmer, size, count):
    if swimmer not in ("mighty", "bear"):
        raise ValueError(f"Unknown swimmer: {swimmer}")
    mighty = swimmer == "mighty"
    image = image.resize((SIDE, SIDE), Image.Resampling.LANCZOS)
    body, limbs, spray, face = separate(image, mighty)
    level = 453 if mighty else 422
    # Split the original water at the swimmer's silhouette. Foam passes in
    # front of the hands, while the taller splashes always stay behind.
    line = np.interp(X, [0, 180, 280, 445, 600],
                     [410, 425, 470, 409, 367] if mighty else [353, 371, 430, 382, 402])
    front, back = cut(spray, Y >= line), cut(spray, Y < line)
    frames = []
    for index in range(count):
        t = index / count
        phase = tau * t
        scene = surface(phase, level)
        # Travelling crests lift the foam on alternating sides of the body.
        dx = 7 * np.sin(X / 60 - phase)
        dy = 12 * np.cos(X / 80 - phase) + 5 * np.sin(X / 35 - 2 * phase)
        rows = np.clip((Y + dy).astype(int), 0, SIDE - 1)
        cols = np.clip((X + dx).astype(int), 0, SIDE - 1)
        for layer in (back, front):
            if layer is front:
                pose, position = stroke(body, limbs, face, phase, mighty)
                immerse(scene, pose, position, level, phase, mighty)
            pixels = np.asarray(layer)[rows, cols]
            water = Image.fromarray(pixels).resize((540, 540), Image.Resampling.LANCZOS)
            scene.alpha_composite(water, (30, 25))
        splash(scene, 226, level - 18, -1, (t - .36) % 1)
        splash(scene, 493, level - 64, 1, (t - .23) % 1)
        if not mighty:
            splash(scene, 117, 342, -1, (2 * t - .2) % 1)
        frames.append(scene.resize((size, size), Image.Resampling.LANCZOS))
    return frames
