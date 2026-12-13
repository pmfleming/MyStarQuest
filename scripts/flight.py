"""Flap Mightyping's wings behind the original foreground illustration."""

from math import cos, radians, sin, tau

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter


def silhouette(size, points):
    mask = Image.new("L", size)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    return np.asarray(mask) > 0


def separate_wings(image):
    # Trace the hood, sleeves, fingers and dress where they overlap the
    # wings. All measurements are in pixels of the 384px source.
    body = silhouette(image.size, [
        (49, 0), (304, 0), (313, 143), (295, 161), (290, 177),
        (287, 185), (296, 184), (301, 189), (307, 186), (309, 188),
        (308, 193), (312, 192), (313, 196), (305, 201), (308, 210),
        (306, 214), (300, 215), (295, 213), (260, 227), (253, 240),
        (269, 300), (240, 383), (110, 383), (145, 275), (160, 258),
        (173, 246), (159, 248), (152, 250), (141, 250), (139, 244),
        (132, 243), (129, 238), (134, 235), (128, 229), (129, 227),
        (138, 229), (141, 222), (146, 220), (155, 221), (158, 222),
        (143, 213), (132, 204), (124, 191), (120, 176), (115, 164), (114, 155),
        (79, 133),
    ])
    pixels = np.asarray(image)
    foreground = pixels.copy()
    foreground[~body] = 0
    x = np.arange(image.width)
    # Continue the plumage behind each arm to its shoulder joint. Otherwise
    # the outline of the stationary hand travels with the swinging wing.
    wings = []
    distance = distance_transform_edt(~body)
    blend = np.clip(1 - distance / 5, 0, 1)[..., None]
    for side, root, joint, dx in [
        (x < 200, [(112, 165), (180, 218), (185, 248), (153, 259), (114, 248)], (177, 235), -46),
        (x >= 200, [(301, 157), (323, 224), (272, 242), (235, 230), (235, 199)], (242, 217), 47),
    ]:
        visible = side & ~body
        patch = silhouette(image.size, root)
        inside = visible & (pixels[..., 3] > 220) & (distance > 3)
        _, nearest = distance_transform_edt(~inside, return_indices=True)
        wing = np.zeros_like(pixels)
        wing[visible] = pixels[visible]
        # Borrow feather detail from further out on this wing, fading it
        # into the edge colours where the feathers taper off.
        fill = gaussian_filter(pixels[tuple(nearest)], sigma=(3, 3, 0))
        feathers = np.roll(pixels, -dx, axis=1)
        weight = np.roll(inside, -dx, axis=1)
        mix = gaussian_filter(weight.astype(float), 4)[..., None] * weight[..., None]
        fill = fill * (1 - mix) + feathers * mix
        wing[patch] = (wing * (1 - blend) + fill * blend)[patch]
        wings.append((Image.fromarray(wing), joint))
    return Image.fromarray(foreground), wings


def flight_frames(image, size, count):
    body, wings = separate_wings(image.resize((384, 384), Image.Resampling.LANCZOS))
    stage = 432
    scale = size / stage
    body_size = round(body.width * scale)
    body = body.resize((body_size, body_size), Image.Resampling.LANCZOS)
    frames = []
    for index in range(count):
        t = index / count
        # A quick power stroke, then a slower return closer to the body.
        phase = t / 0.43 if t < 0.43 else 1 + (t - 0.43) / 0.57
        beat = phase * tau / 2
        down = (1 - cos(beat)) / 2
        span = 1 - 0.22 * down - 0.10 * max(0, -sin(beat)) ** 2
        offset = (round(24 * scale), round((36 + 10 * cos(beat - 0.7)) * scale))
        scene = Image.new("RGBA", (stage, stage))
        for (wing, (x, y)), angle in zip(wings, (-17 + 76 * down, 17 - 76 * down)):
            # Inverse of rotation around the shoulder followed by horizontal
            # foreshortening. The complete feather fan shares one transform.
            c, s = cos(radians(angle)), sin(radians(angle))
            u, v = x + offset[0] / scale, y + offset[1] / scale
            transform = (c / span, -s, x - c * u / span + s * v,
                         s / span, c, y - s * u / span - c * v)
            scene.alpha_composite(wing.transform(scene.size, Image.Transform.AFFINE,
                                                 transform, Image.Resampling.BICUBIC))
        frame = scene.resize((size, size), Image.Resampling.LANCZOS)
        frame.alpha_composite(body, offset)
        frames.append(frame)
    return frames
