"""Mightyping extending a telescopic grabber to catch a leaf."""

from math import cos, radians, sin

import numpy as np
from PIL import Image


def parts(image):
    # Work in the original 384px artwork. The blue pads touch both edges
    # of the central leaf, so follow its colour there to separate the tips.
    pixels = np.asarray(image.resize((384, 384)))
    y, x = np.indices(pixels.shape[:2])
    r, g, b = pixels[..., :3].astype(int).transpose(2, 0, 1)
    leaf = ((y >= 32) & (y < 89) & (x >= 296) & (x <= 325)
            & (g > b) & ((g > r) | ((y < 43) & (x < 320))))
    tree = (y < 48) | ((x >= 335) & (y < 100))
    claw = (x > 267) & (y < 114) & ~tree & ~leaf
    socket = claw & (y > 92) & (y > 0.5 * (x - 291) + 91) & (x < 302)
    shaft = (x >= 242) & (y >= 109) & (y < 0.5 * (x - 246) + 192) & ~claw

    def layer(mask):
        return Image.fromarray(np.where(mask[..., None], pixels, 0).astype("uint8"))

    body = layer(~(tree | leaf | claw | shaft))
    # Keep the whole pale blue pad on the left jaw. Overlap the two
    # pivots under the socket so opening the claw cannot split the hinge.
    jaws = claw & (y < 106)
    split = np.where(y < 90, 306, 296)
    return (body, layer(tree & ~leaf), layer(leaf), layer(shaft), layer(socket),
            layer(jaws & (x < split) & (y < 99)), layer(jaws & (x >= split)))


def place(frame, sprite, pivot, point, angle):
    """Keep the original pixels together as the sprite turns around a joint."""
    c, s = cos(radians(angle)), sin(radians(angle))
    x, y = point
    transform = (c, s, pivot[0] - c * x - s * y, -s, c, pivot[1] + s * x - c * y)
    frame.alpha_composite(sprite.transform(frame.size, Image.Transform.AFFINE,
                                          transform, Image.Resampling.BICUBIC))


def reach_frames(image, size, count):
    body, tree, leaf, shaft, socket, left, right = parts(image)
    # Time, lean about the boots, shaft extension, jaw closure, leaf angle.
    keys = np.array([
        (0, 6, 0.34, 0, 0),
        (0.12, 4, 0.44, 0, 0),
        (0.34, 0, 1, 0, 0),
        (0.42, 0, 1, 1, 0),
        (0.56, -2, 0.95, 1, 20),
        (0.62, -2, 0.95, 1, 20),
        (0.69, -2, 0.95, 0, 18),
        (0.77, -1, 0.78, 0, -12),
        (0.86, 3, 0.5, 0, 6),
        (0.93, 5, 0.38, 0, -2),
        (1, 6, 0.34, 0, 0),
    ])
    frames = []
    for i in range(count):
        t = i / count
        k = np.searchsorted(keys[:, 0], t, side="right")
        a, b = keys[k - 1], keys[k]
        u = (t - a[0]) / (b[0] - a[0])
        lean, extension, close, tug = a[1:] + (b[1:] - a[1:]) * u**2 * (3 - 2 * u)
        frame = tree.copy()
        place(frame, leaf, (318, 32), (318, 32), tug)

        # Slide the silver shaft through the pink handle at its full width.
        # The two jaws share a hinge but close in opposite directions.
        dx, dy = 47 * (extension - 1), -91 * (extension - 1)
        tool = Image.new("RGBA", body.size)
        tool.alpha_composite(shaft, (round(dx), round(dy)))
        tool.paste((0, 0, 0, 0), (0, 196, 384, 384))
        pose = Image.alpha_composite(tool, body)
        hinge = (293, 100)
        joint = (293 + dx, 100 + dy)
        place(pose, left, hinge, joint, -14 + 23 * close)
        place(pose, right, hinge, joint, 15 - 17 * close)
        place(pose, socket, hinge, joint, 0)
        foot = (162, 362) if lean >= 0 else (123, 357)
        place(frame, pose, foot, foot, lean)
        frames.append(frame.resize((size, size), Image.Resampling.LANCZOS))
    return frames
