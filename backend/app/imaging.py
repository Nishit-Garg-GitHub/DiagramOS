import io
from PIL import Image, ImageOps, UnidentifiedImageError
import numpy as np

MAX_BYTES = 8 * 1024 * 1024
MAX_PIXELS = 20_000_000

def prepare(raw: bytes):
    # Inspect dimensions before decoding; normalize EXIF, alpha and aspect ratio.
    if not raw or len(raw) > MAX_BYTES:
        raise ValueError("Choose an image of at most 8 MB.")
    try:
        with Image.open(io.BytesIO(raw)) as im:
            if im.format not in {"PNG", "JPEG", "WEBP"}:
                raise ValueError("Only PNG, JPEG and WebP are supported.")
            if im.width * im.height > MAX_PIXELS:
                raise ValueError("Image exceeds 20 megapixels.")
            if min(im.size) < 32:
                raise ValueError("Image dimensions must be at least 32 pixels.")
            im = ImageOps.exif_transpose(im).convert("RGBA")
            white = Image.new("RGBA", im.size, "white")
            white.alpha_composite(im)
            rgb = np.array(white.convert("RGB"))
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise ValueError("Unreadable or oversized image.") from exc
    import cv2
    h, w = rgb.shape[:2]
    scale = min(1, 1600 / max(w, h))
    if scale < 1:
        size = round(w*scale), round(h*scale)
        if min(size) < 1:
            raise ValueError("Image aspect ratio is too extreme to resize.")
        rgb = cv2.resize(rgb, size, interpolation=cv2.INTER_AREA)
    h, w = rgb.shape[:2]
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    ok, encoded = cv2.imencode(".png", cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR))
    if not ok:
        raise ValueError("Image encoding failed.")
    return encoded.tobytes(), w, h, round(sharpness, 2)
