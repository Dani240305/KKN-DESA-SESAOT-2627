"""Materialize only published album images and metadata for the public gallery."""
import base64
import hashlib
import io
import json
from pathlib import Path

from PIL import Image, ImageOps

output = Path("gallery-output")
output.mkdir(exist_ok=True)
archive = Path("portal-data.json").read_bytes()
revision = hashlib.sha1(b"blob " + str(len(archive)).encode() + b"\0" + archive).hexdigest()
albums = []
for row in json.loads(archive)["public"]["photos"]:
    album = {k: row[k] for k in ("id", "title", "detail", "category", "place", "date", "author") if k in row}
    album["images"] = []
    for item in row.get("images", [row["file"]] if row.get("file") else []):
        data = base64.b64decode(item["data"].split(",", 1)[1], validate=True)
        digest = hashlib.sha256(data).hexdigest()
        with Image.open(io.BytesIO(data)) as original:
            ext = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp"}[original.format]
            full = digest + "." + ext
            thumb = digest + "-512.webp"
            (output / full).write_bytes(data)
            try:
                preset = base64.b64decode(item.get("thumbnail", "").split(",", 1)[1], validate=True)
                with Image.open(io.BytesIO(preset)) as small:
                    if small.format != "WEBP" or max(small.size) > 512 or len(preset) > 131072:
                        raise ValueError("Invalid preview")
                    small.verify()
                (output / thumb).write_bytes(preset)
            except (IndexError, OSError, ValueError):
                preview = ImageOps.exif_transpose(original)
                preview.thumbnail((512, 512), Image.Resampling.LANCZOS)
                preview.save(output / thumb, "WEBP", quality=72, method=4)
        album["images"].append({"name": item["name"], "full": full, "thumb": thumb})
    albums.append(album)
(output / "gallery.json").write_text(json.dumps({"sha": revision, "public": {"photos": albums}}, ensure_ascii=False), encoding="utf-8")
