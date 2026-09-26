"""
Image similarity search pipeline for sticker/pattern designs.

Features:
1. Background normalization (Alpha channel handling, Otsu thresholding with border
   polarity detection, auto-cropping, and canonical black-background normalization).
2. Exact/near-duplicate matching using perceptual hashing (pHash) on the canonical silhouette.
3. Similar-design matching using CLIP (ViT-B/32) embeddings with FAISS cosine similarity
   (with vectorized NumPy fallback).
4. Shape re-ranking using log-transformed Hu moments.
5. Unified tier-based ranking and deduplication.
"""

import io
import json
import logging
import os
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Union

import cv2
import imagehash
import numpy as np
from PIL import Image

logger = logging.getLogger("image_search_pipeline")
logging.basicConfig(level=logging.INFO)

# Optional heavy dependencies (graceful fallback)
try:
    import faiss
    HAS_FAISS = True
except ImportError:
    faiss = None
    HAS_FAISS = False

try:
    import torch
    from transformers import CLIPModel, CLIPProcessor
    HAS_CLIP = True
except ImportError:
    torch = None
    CLIPModel = None
    CLIPProcessor = None
    HAS_CLIP = False

CLIP_MODEL_NAME = os.environ.get("CLIP_MODEL_NAME", "openai/clip-vit-base-patch32")
DEVICE = "cuda" if (HAS_CLIP and torch.cuda.is_available()) else "cpu"
VECTOR_DIM = 512
EXACT_HAMMING_THRESHOLD = int(os.environ.get("EXACT_HAMMING_THRESHOLD", "8"))


def resize_and_pad(
    img_arr: np.ndarray,
    target_size: int = 256,
    is_mask: bool = True
) -> np.ndarray:
    """
    Letterboxes an image/mask into a square canvas of target_size,
    preserving exact aspect ratio with zero distortion.
    """
    h, w = img_arr.shape[:2]
    if h == 0 or w == 0:
        if is_mask:
            return np.zeros((target_size, target_size), dtype=np.uint8)
        return np.zeros((target_size, target_size, 3), dtype=np.uint8)

    scale = target_size / max(h, w)
    nw, nh = max(1, int(round(w * scale))), max(1, int(round(h * scale)))
    interp = cv2.INTER_NEAREST if is_mask else cv2.INTER_AREA
    resized = cv2.resize(img_arr, (nw, nh), interpolation=interp)

    dx = (target_size - nw) // 2
    dy = (target_size - nh) // 2

    if is_mask:
        canvas = np.zeros((target_size, target_size), dtype=np.uint8)
        canvas[dy:dy + nh, dx:dx + nw] = resized
        return canvas
    else:
        canvas = np.zeros((target_size, target_size, 3), dtype=np.uint8)
        canvas[dy:dy + nh, dx:dx + nw] = resized
        return canvas


def normalize_background(img: Image.Image) -> Tuple[np.ndarray, Image.Image]:
    """
    Normalizes sticker/pattern designs by stripping background influence:
    1. Alpha channel check: If RGBA and has transparency (alpha < 250),
       extracts foreground mask where alpha > 15.
    2. Flattened images (solid black or white background): Converts to grayscale
       and applies Otsu's thresholding. Samples the 2-pixel image perimeter to detect
       background polarity. If the border is bright, inverts the threshold so that
       FOREGROUND = 255 (White) and BACKGROUND = 0 (Black) universally.
    3. Auto-crops to the tight bounding box of the foreground (with 3% padding).
    4. Produces:
       - canonical_silhouette: 256x256 uint8 binary mask (255=Fg, 0=Bg).
       - normalized_crop: 224x224 RGB PIL image with masked background.
    """
    img_np = np.array(img)

    # 1. Check alpha channel
    has_alpha = False
    if img.mode == "RGBA" or (img_np.ndim == 3 and img_np.shape[2] == 4):
        alpha = img_np[:, :, 3]
        if np.any(alpha < 250):  # Real transparency exists
            has_alpha = True
            mask = (alpha > 15).astype(np.uint8) * 255
            rgb = img_np[:, :, :3]
        else:
            rgb = img_np[:, :, :3]
    elif img_np.ndim == 2:
        rgb = cv2.cvtColor(img_np, cv2.COLOR_GRAY2RGB)
    elif img_np.ndim == 3 and img_np.shape[2] == 3:
        rgb = img_np
    else:
        rgb = np.array(img.convert("RGB"))

    # 2. Otsu thresholding if no alpha channel
    if not has_alpha:
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        _, thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

        # Sample border pixels (top, bottom, left, right 2px)
        h, w = thresh.shape
        b_top = thresh[:2, :].flatten()
        b_bottom = thresh[-2:, :].flatten()
        b_left = thresh[:, :2].flatten()
        b_right = thresh[:, -2:].flatten()
        border_pixels = np.concatenate([b_top, b_bottom, b_left, b_right])

        # If border is predominantly bright/white, background is white -> invert
        if np.mean(border_pixels) > 127.5:
            mask = cv2.bitwise_not(thresh)
        else:
            mask = thresh

    # Remove small speckles/noise
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)

    # 3. Auto-crop to bounding box of foreground
    coords = cv2.findNonZero(mask)
    if coords is not None and len(coords) > 0:
        x, y, bw, bh = cv2.boundingRect(coords)
        pad_x = max(2, int(bw * 0.03))
        pad_y = max(2, int(bh * 0.03))
        x0 = max(0, x - pad_x)
        y0 = max(0, y - pad_y)
        x1 = min(rgb.shape[1], x + bw + pad_x)
        y1 = min(rgb.shape[0], y + bh + pad_y)
    else:
        x0, y0, x1, y1 = 0, 0, rgb.shape[1], rgb.shape[0]

    cropped_mask = mask[y0:y1, x0:x1]
    cropped_rgb = rgb[y0:y1, x0:x1]

    # 4. Generate canonical 256x256 silhouette
    canonical_silhouette = resize_and_pad(cropped_mask, target_size=256, is_mask=True)

    # 5. Mask background out of RGB crop (set background to 0) and letterbox to 224x224
    masked_rgb = cropped_rgb.copy()
    if masked_rgb.shape[:2] == cropped_mask.shape[:2]:
        masked_rgb[cropped_mask == 0] = 0

    normalized_rgb_arr = resize_and_pad(masked_rgb, target_size=224, is_mask=False)
    normalized_crop = Image.fromarray(normalized_rgb_arr)

    return canonical_silhouette, normalized_crop


def compute_phash(silhouette: np.ndarray) -> imagehash.ImageHash:
    """Computes a 64-bit perceptual hash on the normalized silhouette."""
    return imagehash.phash(Image.fromarray(silhouette))


def compute_hu_moments(silhouette: np.ndarray) -> np.ndarray:
    """
    Computes 7 log-transformed Hu moments on the silhouette contour/shape.
    Scale, translation, and rotation invariant.
    """
    moments = cv2.moments(silhouette)
    hu = cv2.HuMoments(moments).flatten()
    log_hu = -np.sign(hu) * np.log10(np.abs(hu) + 1e-12)
    return log_hu


def compute_lightweight_feature(silhouette: np.ndarray, rgb_crop: Image.Image) -> np.ndarray:
    """
    Lightweight 512-dim feature vector when deep CLIP is initializing or offline:
    Combines normalized contour/radial shape features and color spatial moments.
    L2 normalized.
    """
    # 1. 256-bin spatial contour density (16x16 grid)
    small_sil = cv2.resize(silhouette, (16, 16), interpolation=cv2.INTER_AREA).flatten() / 255.0
    # 2. 256-bin color spatial grid (16x16 grayscale)
    gray = cv2.cvtColor(np.array(rgb_crop), cv2.COLOR_RGB2GRAY)
    small_color = cv2.resize(gray, (16, 16), interpolation=cv2.INTER_AREA).flatten() / 255.0

    vec = np.concatenate([small_sil, small_color]).astype(np.float32)
    norm = np.linalg.norm(vec)
    if norm > 0:
        vec = vec / norm
    return vec


class SearchIndex:
    """
    Hybrid search engine combining:
    - Perceptual Hash index for exact/near-duplicate matching.
    - FAISS IndexFlatIP (512-dim) for CLIP visual semantic search (or vectorized NumPy).
    - Hu Moments for contour/shape re-ranking.
    """

    def __init__(
        self,
        index_dir: Union[str, Path] = ".",
        clip_model_name: str = CLIP_MODEL_NAME
    ):
        self.index_dir = Path(index_dir)
        self.meta_path = self.index_dir / "index.json"
        self.faiss_path = self.index_dir / "index.faiss"

        self.clip_model_name = clip_model_name
        self.model: Optional[Any] = None
        self.processor: Optional[Any] = None

        self.items: List[Dict[str, Any]] = []
        self.vectors: Optional[np.ndarray] = None
        self.faiss_index: Optional[Any] = faiss.IndexFlatIP(VECTOR_DIM) if HAS_FAISS else None

    def _ensure_model_loaded(self):
        """Loads CLIP model and processor lazily if available."""
        if not HAS_CLIP:
            logger.info("Torch/Transformers not installed; running in lightweight feature mode.")
            return

        if self.model is None or self.processor is None:
            logger.info(f"Loading CLIP model: {self.clip_model_name} on {DEVICE}...")
            self.processor = CLIPProcessor.from_pretrained(self.clip_model_name)
            self.model = CLIPModel.from_pretrained(self.clip_model_name).to(DEVICE)
            self.model.eval()
            logger.info("CLIP model successfully loaded.")

    def compute_embedding(self, silhouette: np.ndarray, rgb_crop: Image.Image) -> np.ndarray:
        """Computes an L2-normalized 512-dim embedding (CLIP or lightweight)."""
        if HAS_CLIP:
            try:
                self._ensure_model_loaded()
                inputs = self.processor(images=rgb_crop, return_tensors="pt").to(DEVICE)
                with torch.no_grad():
                    emb = self.model.get_image_features(**inputs)
                    if hasattr(emb, "pooler_output") and emb.pooler_output is not None:
                        emb = emb.pooler_output
                    elif hasattr(emb, "image_embeds") and emb.image_embeds is not None:
                        emb = emb.image_embeds
                    elif not isinstance(emb, torch.Tensor) and hasattr(emb, "__getitem__"):
                        emb = emb[0]
                    emb = emb / emb.norm(p=2, dim=-1, keepdim=True)
                    return emb.cpu().numpy().flatten().astype(np.float32)
            except Exception as e:
                logger.warning(f"CLIP embedding failed, falling back to lightweight: {e}")

        return compute_lightweight_feature(silhouette, rgb_crop)

    def load(self) -> bool:
        """Loads index metadata and FAISS index from disk."""
        if self.meta_path.exists():
            try:
                data = json.loads(self.meta_path.read_text())
                if isinstance(data, dict) and "items" in data:
                    self.items = data["items"]
                    if "vectors" in data:
                        self.vectors = np.array(data["vectors"], dtype=np.float32)
                elif isinstance(data, list):
                    self.items = data

                if HAS_FAISS and self.faiss_path.exists():
                    self.faiss_index = faiss.read_index(str(self.faiss_path))
                elif self.vectors is not None and HAS_FAISS:
                    self.faiss_index = faiss.IndexFlatIP(VECTOR_DIM)
                    self.faiss_index.add(self.vectors)

                logger.info(f"Loaded {len(self.items)} items from {self.meta_path}")
                return True
            except Exception as e:
                logger.error(f"Failed to load existing index: {e}")
        return False

    def save(self):
        """Saves metadata and vector index to disk."""
        self.index_dir.mkdir(parents=True, exist_ok=True)
        data = {
            "items": self.items,
            "vectors": self.vectors.tolist() if self.vectors is not None else []
        }
        self.meta_path.write_text(json.dumps(data, indent=2))
        if HAS_FAISS and self.faiss_index is not None:
            faiss.write_index(self.faiss_index, str(self.faiss_path))
        logger.info(f"Saved {len(self.items)} items to {self.meta_path}")

    def build_from_directory(
        self,
        image_store_path: Path,
        valid_extensions: Tuple[str, ...] = (".jpg", ".jpeg", ".png", ".webp")
    ) -> int:
        """
        Processes every image in image_store_path, normalizes background,
        computes pHash, Hu moments, and embeddings, and builds index.
        """
        image_store_path.mkdir(parents=True, exist_ok=True)
        if HAS_CLIP:
            self._ensure_model_loaded()

        new_items: List[Dict[str, Any]] = []
        vectors: List[np.ndarray] = []

        files = [
            p for p in image_store_path.iterdir()
            if p.suffix.lower() in valid_extensions and p.stat().st_size > 0
        ]
        files.sort(key=lambda p: p.name)

        logger.info(f"Building index over {len(files)} images in {image_store_path}...")

        for p in files:
            try:
                with Image.open(p) as img:
                    silhouette, rgb_crop = normalize_background(img)
                    h_obj = compute_phash(silhouette)
                    hu_moments = compute_hu_moments(silhouette)
                    emb = self.compute_embedding(silhouette, rgb_crop)

                    new_items.append({
                        "filename": p.name,
                        "phash": str(h_obj),
                        "hu_moments": hu_moments.tolist(),
                    })
                    vectors.append(emb)
            except Exception as e:
                logger.warning(f"Skipping {p.name}: {e}")

        if vectors:
            mat = np.vstack(vectors).astype(np.float32)
            self.vectors = mat
            if HAS_FAISS:
                self.faiss_index = faiss.IndexFlatIP(VECTOR_DIM)
                self.faiss_index.add(mat)
            self.items = new_items
            self.save()
            logger.info(f"Successfully indexed {len(new_items)} images.")
        else:
            self.items = []
            self.vectors = None
            if HAS_FAISS:
                self.faiss_index = faiss.IndexFlatIP(VECTOR_DIM)

        return len(self.items)

    def query(
        self,
        img: Image.Image,
        top_k: int = 10,
        exact_threshold: int = EXACT_HAMMING_THRESHOLD
    ) -> List[Dict[str, Any]]:
        """
        Performs dual search:
        1. Exact match via silhouette pHash (Hamming distance <= exact_threshold).
        2. Vector search via cosine similarity (FAISS or NumPy) + Hu moments re-ranking.
        3. Merges results with exact matches ranked above similar matches.
        """
        if not self.items:
            return []

        # 1. Normalize input image
        silhouette, rgb_crop = normalize_background(img)
        query_phash = compute_phash(silhouette)
        query_hu = compute_hu_moments(silhouette)
        query_emb = self.compute_embedding(silhouette, rgb_crop).reshape(1, -1)

        # 2. Search hash index for exact matches
        exact_matches = []
        for idx, item in enumerate(self.items):
            stored_hash = imagehash.hex_to_hash(item["phash"])
            dist = query_phash - stored_hash
            if dist <= exact_threshold:
                score = max(0.85, 1.0 - (dist / 64.0))
                exact_matches.append({
                    "filename": item["filename"],
                    "score": round(float(score), 4),
                    "hamming_dist": int(dist),
                    "match_type": "exact",
                    "idx": idx,
                })

        exact_matches.sort(key=lambda m: m["hamming_dist"])
        exact_filenames = {m["filename"] for m in exact_matches}

        # 3. Vector search for similar matches
        similar_matches = []
        if HAS_FAISS and self.faiss_index is not None and self.faiss_index.ntotal > 0:
            k_search = min(max(top_k * 2, 20), self.faiss_index.ntotal)
            scores, indices = self.faiss_index.search(query_emb, k_search)
            candidate_pairs = list(zip(scores[0], indices[0]))
        elif self.vectors is not None and len(self.vectors) > 0:
            # Vectorized NumPy cosine similarity
            sim_scores = np.dot(query_emb, self.vectors.T)[0]
            top_indices = np.argsort(sim_scores)[::-1][:max(top_k * 2, 20)]
            candidate_pairs = [(sim_scores[i], i) for i in top_indices]
        else:
            candidate_pairs = []

        for sim_score, idx in candidate_pairs:
            if idx < 0 or idx >= len(self.items):
                continue
            item = self.items[idx]
            fname = item["filename"]
            if fname in exact_filenames:
                continue

            cos_sim = max(0.0, float(sim_score))

            # Hu moments shape distance
            item_hu = np.array(item["hu_moments"], dtype=np.float32)
            hu_dist = float(np.linalg.norm(query_hu - item_hu))
            shape_sim = float(np.exp(-0.15 * min(hu_dist, 20.0)))

            blended_score = 0.75 * cos_sim + 0.25 * shape_sim

            similar_matches.append({
                "filename": fname,
                "score": round(float(blended_score), 4),
                "match_type": "similar",
                "idx": int(idx),
            })

        similar_matches.sort(key=lambda m: m["score"], reverse=True)

        # 4. Merge results: exact matches in Tier 1, similar in Tier 2
        results = exact_matches + similar_matches
        return results[:top_k]
