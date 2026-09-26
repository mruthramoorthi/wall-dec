"""
Image vector-search microservice (FastAPI).

Single responsibility: given a captured photo/sticker design, return the top-10 closest
matches from the configured image store, by filename. Node proxies to this
service and never calls it from the browser directly.
"""

import io
import logging
import os
from pathlib import Path

from fastapi import FastAPI, File, UploadFile
from PIL import Image

from pipeline import SearchIndex, EXACT_HAMMING_THRESHOLD

logger = logging.getLogger("image_search_service")
logging.basicConfig(level=logging.INFO)

IMAGE_STORE_PATH = Path(os.environ.get("IMAGE_STORE_PATH", "./image-store"))
INDEX_DIR = Path(os.environ.get("INDEX_DIR", "."))

app = FastAPI(title="Inventory ERP - Image Search Service")
search_engine = SearchIndex(index_dir=INDEX_DIR)


@app.on_event("startup")
def startup():
    IMAGE_STORE_PATH.mkdir(parents=True, exist_ok=True)
    loaded = search_engine.load()
    if not loaded:
        logger.info("No pre-existing index found; building initial index...")
        search_engine.build_from_directory(IMAGE_STORE_PATH)
    else:
        # Warm up the CLIP model in background so service is immediately healthy
        logger.info("Index loaded. Warming up CLIP model in background...")
        import threading
        threading.Thread(target=search_engine._ensure_model_loaded, daemon=True).start()
    logger.info(f"Service ready. Total indexed items: {len(search_engine.items)}")


@app.post("/reindex")
def reindex():
    logger.info("Triggering reindex on demand...")
    count = search_engine.build_from_directory(IMAGE_STORE_PATH)
    return {"indexed": count}


@app.post("/search")
async def search(file: UploadFile = File(...)):
    contents = await file.read()
    if not contents:
        return []

    try:
        query_img = Image.open(io.BytesIO(contents))
        matches = search_engine.query(query_img, top_k=10, exact_threshold=EXACT_HAMMING_THRESHOLD)
        return matches
    except Exception as e:
        logger.error(f"Error during image search: {e}", exc_info=True)
        return []


@app.get("/health")
def health():
    return {
        "ok": True,
        "indexed_images": len(search_engine.items),
        "model_loaded": search_engine.model is not None,
    }
