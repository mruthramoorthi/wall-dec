"""
Test suite validating the sticker/pattern similarity search pipeline.

Validates:
1. Normalization & Inverted Background Invariance (black-vs-white backgrounds).
2. Auto-cropping & Padding Invariance.
3. Alpha transparency vs flattened PNG equivalence.
4. Self-lookup: Querying with an indexed image returns that image as #1 with similarity ≈ 1.0 / hash distance = 0.
5. Combined ranking: Exact matches ranked before similar matches.
"""

import os
import shutil
import tempfile
import unittest
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

from pipeline import (
    SearchIndex,
    compute_hu_moments,
    compute_phash,
    normalize_background,
)


def create_sample_sticker(
    bg_color: tuple = (255, 255, 255),
    size: tuple = (400, 400),
    padding: int = 50,
    with_alpha: bool = False
) -> Image.Image:
    """
    Synthesizes a distinct star/starburst decal pattern inside the given canvas.
    """
    mode = "RGBA" if with_alpha else "RGB"
    img = Image.new(mode, size, bg_color if not with_alpha else (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    w, h = size
    cx, cy = w // 2, h // 2
    r_outer = min(cx, cy) - padding
    r_inner = r_outer // 2.5

    # 5-pointed star points
    points = []
    for i in range(10):
        angle = i * (np.pi / 5) - (np.pi / 2)
        r = r_outer if i % 2 == 0 else r_inner
        px = cx + int(r * np.cos(angle))
        py = cy + int(r * np.sin(angle))
        points.append((px, py))

    # Dark blue / purple decal color
    fill_color = (30, 64, 175) if not with_alpha else (30, 64, 175, 255)
    draw.polygon(points, fill=fill_color)
    # Inner circle cutout / pattern
    draw.ellipse([cx - 20, cy - 20, cx + 20, cy + 20], fill=bg_color if not with_alpha else (0, 0, 0, 0))

    return img


class TestImageSearchPipeline(unittest.TestCase):

    def test_background_inversion_invariance(self):
        """
        Same sticker design on white background vs solid black background
        MUST normalize to the identical canonical silhouette and near-identical pHash.
        """
        white_bg_img = create_sample_sticker(bg_color=(255, 255, 255), padding=40)
        black_bg_img = create_sample_sticker(bg_color=(0, 0, 0), padding=40)

        sil_white, crop_white = normalize_background(white_bg_img)
        sil_black, crop_black = normalize_background(black_bg_img)

        # Both canonical silhouettes should have foreground=255 and background=0
        self.assertEqual(sil_white.shape, (256, 256))
        self.assertEqual(sil_black.shape, (256, 256))

        # Check foreground pixels exist in both
        self.assertGreater(np.sum(sil_white == 255), 1000)
        self.assertGreater(np.sum(sil_black == 255), 1000)

        # Check background borders are 0 (black)
        self.assertEqual(sil_white[0, 0], 0)
        self.assertEqual(sil_black[0, 0], 0)

        # Compute pHash on both silhouettes
        hash_white = compute_phash(sil_white)
        hash_black = compute_phash(sil_black)
        hamming_dist = hash_white - hash_black

        print(f"\n[Test] Inverted Background pHash Hamming distance: {hamming_dist}")
        self.assertLessEqual(
            hamming_dist,
            4,
            f"White vs Black background produced differing hashes: dist={hamming_dist}"
        )

    def test_padding_and_crop_invariance(self):
        """
        Different padding/positioning of the same sticker must be normalized
        by auto-cropping to produce near-identical pHash.
        """
        img_tight = create_sample_sticker(bg_color=(255, 255, 255), size=(300, 300), padding=10)
        img_padded = create_sample_sticker(bg_color=(255, 255, 255), size=(600, 600), padding=150)

        sil_tight, _ = normalize_background(img_tight)
        sil_padded, _ = normalize_background(img_padded)

        hash_tight = compute_phash(sil_tight)
        hash_padded = compute_phash(sil_padded)
        dist = hash_tight - hash_padded

        print(f"[Test] Padding variance Hamming distance: {dist}")
        self.assertLessEqual(dist, 4)

    def test_alpha_transparency_equivalence(self):
        """
        An RGBA transparent image and a white-background flattened version
        must yield the same canonical silhouette.
        """
        rgba_img = create_sample_sticker(with_alpha=True, padding=30)
        rgb_img = create_sample_sticker(bg_color=(255, 255, 255), padding=30)

        sil_rgba, _ = normalize_background(rgba_img)
        sil_rgb, _ = normalize_background(rgb_img)

        hash_rgba = compute_phash(sil_rgba)
        hash_rgb = compute_phash(sil_rgb)
        dist = hash_rgba - hash_rgb

        print(f"[Test] RGBA transparent vs RGB flattened Hamming distance: {dist}")
        self.assertLessEqual(dist, 4)

    def test_hu_moments_stability(self):
        """
        Hu moments of the normalized silhouette must remain consistent across scale/backgrounds.
        """
        white_img = create_sample_sticker(bg_color=(255, 255, 255), padding=40)
        black_img = create_sample_sticker(bg_color=(0, 0, 0), padding=40)

        sil_w, _ = normalize_background(white_img)
        sil_b, _ = normalize_background(black_img)

        hu_w = compute_hu_moments(sil_w)
        hu_b = compute_hu_moments(sil_b)

        diff = np.linalg.norm(hu_w - hu_b)
        print(f"[Test] Hu moments Euclidean distance (White vs Black bg): {diff:.4f}")
        self.assertLess(diff, 2.0)

    def test_search_index_self_lookup_and_ranking(self):
        """
        End-to-end integration test:
        1. Index sample sticker images.
        2. Query with an existing image -> MUST return itself as #1 with similarity ≈ 1.0, distance = 0, match_type='exact'.
        3. Query with an inverted-background version -> MUST return the indexed image in top results as exact/near-duplicate.
        """
        tmp_dir = Path(tempfile.mkdtemp())
        store_dir = tmp_dir / "store"
        store_dir.mkdir()

        try:
            # Create indexed images
            star_img = create_sample_sticker(bg_color=(255, 255, 255), size=(400, 400), padding=30)
            star_img.save(store_dir / "design_star.jpg")

            # Create a different shape (e.g. rectangle decal)
            rect_img = Image.new("RGB", (400, 400), (255, 255, 255))
            d = ImageDraw.Draw(rect_img)
            d.rectangle([50, 100, 350, 300], fill=(220, 38, 38))
            rect_img.save(store_dir / "design_rect.jpg")

            # Build index
            index = SearchIndex(index_dir=tmp_dir)
            indexed_count = index.build_from_directory(store_dir)
            self.assertEqual(indexed_count, 2)

            # 1. Exact self-lookup
            results = index.query(star_img, top_k=5)
            self.assertGreater(len(results), 0)
            top_result = results[0]
            print(f"[Test] Self-lookup top result: {top_result}")
            self.assertEqual(top_result["filename"], "design_star.jpg")
            self.assertGreaterEqual(top_result["score"], 0.98)
            self.assertEqual(top_result["match_type"], "exact")
            self.assertEqual(top_result.get("hamming_dist"), 0)

            # 2. Inverted background lookup (black background)
            star_black_bg = create_sample_sticker(bg_color=(0, 0, 0), size=(450, 450), padding=50)
            results_inv = index.query(star_black_bg, top_k=5)
            self.assertGreater(len(results_inv), 0)
            top_inv = results_inv[0]
            print(f"[Test] Inverted-bg query top result: {top_inv}")
            self.assertEqual(top_inv["filename"], "design_star.jpg")
            self.assertEqual(top_inv["match_type"], "exact")
            self.assertGreaterEqual(top_inv["score"], 0.90)

        finally:
            shutil.rmtree(tmp_dir, ignore_errors=True)


if __name__ == "__main__":
    unittest.main()
