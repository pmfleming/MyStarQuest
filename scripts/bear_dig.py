"""Alternate the crowned bear's forepaws as she digs in the Who Am I clue."""

from math import cos, sin, tau

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_erosion, distance_transform_edt, gaussian_filter, label


def outline(points):
    area = Image.new("L", (768, 768))
    ImageDraw.Draw(area).polygon(points, fill=255)
    return np.asarray(area) > 0


def sprite(pixels, mask):
    return Image.fromarray(np.where(mask[..., None], pixels, 0).astype("uint8"))


def fill(pixels, valid):
    """Continue nearby texture underneath a clod or a moving limb."""
    distance, nearest = distance_transform_edt(~binary_erosion(valid, iterations=2), return_indices=True)
    colour = pixels[tuple(nearest)]
    soft = gaussian_filter(colour, sigma=(10, 10, 0))
    weight = np.clip(distance / 3, 0, 1)[..., None]
    return (colour * (1 - weight) + soft * weight).astype("uint8")


def separate(image):
    pixels = np.asarray(image.resize((768, 768)))
    r, g, b, alpha = pixels.astype(int).transpose(2, 0, 1)
    y, x = np.indices(alpha.shape)
    head = outline([(214, 0), (680, 0), (680, 350), (551, 406),
                    (528, 414), (494, 421), (431, 423), (396, 418),
                    (345, 394), (294, 360), (262, 331), (245, 302),
                    (241, 270), (250, 231), (214, 220)])
    left = outline([(274, 342), (340, 361), (353, 435), (392, 477),
                    (408, 507), (414, 535), (406, 558), (382, 573),
                    (348, 579), (323, 575), (286, 541), (254, 509),
                    (235, 479), (229, 444), (234, 398), (251, 365)])
    right = outline([(476, 407), (536, 406), (570, 442), (588, 480),
                     (596, 526), (590, 558), (565, 591), (534, 610),
                     (492, 615), (467, 609), (454, 593), (454, 573),
                     (463, 540), (478, 506), (468, 468)])
    back = outline([(145, 221), (240, 221), (316, 289), (325, 424),
                    (242, 492), (187, 554), (194, 601), (45, 605),
                    (45, 556), (115, 454), (132, 387)])
    torso = outline([(218, 307), (473, 342), (499, 416), (463, 489),
                     (476, 540), (424, 561), (337, 534), (290, 509),
                     (254, 478), (232, 441), (218, 398)])
    # Soil in the original illustration overlaps the fur. Separate it
    # first so the same flecks don't follow the paws on their return.
    fur = (b > g + 22) & (r > 155) & (alpha > 220)
    clean = fill(pixels, fur & (left | right | back) & ~head)
    legs = sprite(clean, back & (alpha > 80) & ~head)
    belly = (x > 344) & (x < 462) & (y < 508) & (r > 195) & (b > 90)
    chest = fill(pixels, torso & ~head & ~left & ~right & (fur | belly))
    body = sprite(chest, torso)

    earth = (alpha > 100) & (y > 512) & (b < g + 8) & (r < 191)
    rough = 3 * np.sin(x / 8) + 2 * np.cos(x / 3)
    hole = ((x - 433) / 192)**2 + ((y - 608 - rough) / 69)**2 < 1
    soil = pixels.copy()
    missing = hole & (~earth | (r > g * 2.45 + 6))
    soil[missing] = pixels[580 + y[missing] % 64, 383 + x[missing] % 70]
    soil[hole, 3] = 255
    shade = np.clip((y - 527) / 116, 0, 1)
    soil[..., :3] = (soil[..., :3] * (1 - 0.6 * shade[..., None])).astype("uint8")
    bank = (alpha > 90) & (y > 582) & (x > 100) & ((y > 618) | earth)
    bank &= (x < 608) | (y > 607 + 6 * np.sin(x / 8))
    ground = sprite(soil, hole)
    ground.alpha_composite(sprite(pixels, bank & ~hole))
    edge = 635 - ((x - 431) / 25)**2 + 7 * np.sin(x / 12) + rough
    lip = sprite(pixels, bank & (y > edge))

    # Reuse the loose rocks from the original spray.
    regions, _ = label(alpha > 75)
    clods = []
    for cx, cy in [(100, 403), (644, 410), (610, 452), (100, 450),
                   (670, 478), (649, 548), (702, 562)]:
        rock = sprite(pixels, regions == regions[cy, cx])
        clods.append(rock.crop(rock.getbbox()))
    # Keep both shoulder joints covered even at maximum reach. Extend
    # the fur behind the head where the original stops at the chin.
    left |= (x - 292)**2 + (y - 393)**2 < 60**2
    right |= (x - 523)**2 + (y - 448)**2 < 54**2
    return (legs, body, sprite(pixels, head), sprite(clean, left),
            sprite(clean, right), ground, lip, clods)


def stroke(scene, arm, left, t):
    # Reach in, bury the paw, rake outwards, then lift clear of the soil.
    keys = np.array([(0, -13, -20), (0.13, -17, 26), (0.24, -9, 91),
                     (0.38, 17, 89), (0.54, 54, 2), (0.69, 43, -30),
                     (0.87, 7, -40), (1, -13, -20)])
    k = np.searchsorted(keys[:, 0], t, side="right")
    a, b = keys[k - 1], keys[k]
    u = (t - a[0]) / (b[0] - a[0])
    turn, drop = a[1:] + (b[1:] - a[1:]) * u**2 * (3 - 2 * u)
    joint = (295, 389) if left else (523, 448)
    angle = -turn if left else turn
    moved = arm.rotate(angle, Image.Resampling.BICUBIC, center=joint)
    # Extend the upper arm from its fixed shoulder. The forepaw travels
    # as a single piece all the way through the scrape and recovery.
    shift = round(drop * (1 if left else 0.73))
    reach = joint[1] + (78 if left else 65)
    top = joint[1] - 25
    upper = moved.crop((0, top, 768, reach)).resize(
        (768, reach - top + shift), Image.Resampling.BICUBIC)
    scene.alpha_composite(moved.crop((0, 0, 768, top)))
    scene.alpha_composite(upper, (0, top))
    scene.alpha_composite(moved.crop((0, reach, 768, 768)), (0, reach + shift))


def spray(scene, clods, left, t):
    # A staggered burst from the paw follows the direction of its scrape.
    for i in range(18):
        age = (t - 0.36 - (i % 5) * 0.022) % 1
        duration = 0.28 + 0.02 * (i % 4)
        if age >= duration:
            continue
        u = age / duration
        height = 73 + (i * 47) % 144
        direction = -1 if left else 1
        span = (135 + (i * 61) % 114) if left else (90 + (i * 43) % 79)
        # Fine grains travel faster and clear the paw ahead of the clods.
        fine = i >= 13
        if fine:
            span = (290 if left else 207) - (i % 4) * 13
        x = (297 if left else 552) + direction * (u * span + 10 * (i % 4))
        y = 618 + 28 * u - 4 * height * u * (1 - u)
        clod = clods[i % len(clods)]
        scale = (0.5 + 0.2 * (i % 3)) * min(1, (1 - u) * 7, u * 10)
        if fine:
            scale *= 0.45
        size = tuple(max(1, round(d * scale)) for d in clod.size)
        piece = clod.resize(size, Image.Resampling.LANCZOS)
        piece = piece.rotate(direction * u * 270, Image.Resampling.BICUBIC, expand=True)
        scene.alpha_composite(piece, (round(x - piece.width / 2), round(y - piece.height / 2)))


def bear_dig_frames(image, size, count):
    legs, body, head, left, right, ground, lip, clods = separate(image)
    frames = []
    for i in range(count):
        t = i / count
        scene = legs.copy()
        nod = 0.5 - 0.5 * cos(2 * tau * t)
        scene.alpha_composite(body, (0, round(12 * nod)))
        scene.alpha_composite(ground)
        opposite = (t + 0.5) % 1
        stroke(scene, right, False, opposite)
        stroke(scene, left, True, t)
        scene.alpha_composite(lip)
        roll = 4 * sin(tau * t)
        face = head.rotate(roll, Image.Resampling.BICUBIC, center=(423, 380))
        scene.alpha_composite(face, (round(12 * roll / 4), round(31 * nod - 7)))
        spray(scene, clods, True, t)
        spray(scene, clods, False, opposite)
        frames.append(scene.resize((size, size), Image.Resampling.LANCZOS))
    return frames
