"""
Builds/refreshes the hybrid sticker/pattern search index (pHash + CLIP + Hu Moments + FAISS)
over every image in IMAGE_STORE_PATH.
"""

import os
from pathlib import Path
from pipeline import SearchIndex

IMAGE_STORE_PATH = Path(os.environ.get("IMAGE_STORE_PATH", "./image-store"))
INDEX_DIR = Path(os.environ.get("INDEX_DIR", "."))


def build_index() -> dict:
    search_index = SearchIndex(index_dir=INDEX_DIR)
    count = search_index.build_from_directory(IMAGE_STORE_PATH)
    print(f"Successfully built index for {count} images in {INDEX_DIR}")
    return search_index.items


if __name__ == "__main__":
    build_index()
