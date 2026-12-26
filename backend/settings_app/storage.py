"""
Minimal, zero-dependency Supabase Storage helper for repair gallery images.

Validates file size, MIME type, and magic bytes before uploading under a random
UUID path so user-supplied filenames or non-image payloads are never stored.
"""

from __future__ import annotations

import logging
import urllib.error
import urllib.parse
import urllib.request
import uuid

from django.conf import settings

logger = logging.getLogger(__name__)

MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB

# Magic-byte validation mapped to canonical (content_type, extension).
ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


class StorageConfigurationError(Exception):
    """Raised when Supabase Storage credentials are not configured."""


class StorageUploadError(Exception):
    """Raised when uploading an image to Supabase Storage fails."""


class InvalidImageError(Exception):
    """Raised when the uploaded file fails type, signature, or size validation."""


def detect_image_type(header_bytes: bytes) -> tuple[str, str] | None:
    """Return (content_type, extension) if header matches JPEG, PNG, or WebP."""
    if header_bytes.startswith(b"\xff\xd8\xff"):
        return ("image/jpeg", ".jpg")
    if header_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return ("image/png", ".png")
    if (
        len(header_bytes) >= 12
        and header_bytes[:4] == b"RIFF"
        and header_bytes[8:12] == b"WEBP"
    ):
        return ("image/webp", ".webp")
    return None


def validate_image_upload(uploaded_file) -> tuple[bytes, str, str]:
    """Validate uploaded image size, MIME type, and magic-byte signature."""
    size = getattr(uploaded_file, "size", 0) or 0
    if size <= 0:
        raise InvalidImageError("Image file is empty.")
    if size > MAX_IMAGE_BYTES:
        raise InvalidImageError("Image file must be 5 MB or smaller.")

    data = uploaded_file.read()
    if len(data) > MAX_IMAGE_BYTES:
        raise InvalidImageError("Image file must be 5 MB or smaller.")

    detected = detect_image_type(data[:16])
    if detected is None:
        raise InvalidImageError("Only JPEG, PNG, and WebP images are supported.")

    content_type, extension = detected
    declared_type = (getattr(uploaded_file, "content_type", "") or "").lower().split(";")[0].strip()
    if declared_type and declared_type in ALLOWED_IMAGE_TYPES and declared_type != content_type:
        raise InvalidImageError("Image file content does not match its declared type.")

    return data, content_type, extension


def _get_storage_config() -> tuple[str, str, str]:
    supabase_url = (getattr(settings, "SUPABASE_URL", "") or "").strip().rstrip("/")
    service_key = (getattr(settings, "SUPABASE_SERVICE_ROLE_KEY", "") or "").strip()
    bucket = (getattr(settings, "SUPABASE_STORAGE_BUCKET", "") or "repair-photos").strip()

    if not supabase_url or not service_key:
        raise StorageConfigurationError(
            "Photo uploads are not configured yet. Set SUPABASE_URL and "
            "SUPABASE_SERVICE_ROLE_KEY in the backend environment."
        )
    if not supabase_url.startswith("https://"):
        raise StorageConfigurationError("SUPABASE_URL must start with https://.")

    return supabase_url, service_key, bucket


def upload_repair_photo(uploaded_file) -> tuple[str, str]:
    """
    Upload a validated repair image to Supabase Storage.

    Returns (public_url, storage_path).
    """
    data, content_type, extension = validate_image_upload(uploaded_file)
    supabase_url, service_key, bucket = _get_storage_config()

    storage_path = f"repairs/{uuid.uuid4().hex}{extension}"
    encoded_bucket = urllib.parse.quote(bucket, safe="")
    encoded_path = urllib.parse.quote(storage_path, safe="/")
    upload_url = f"{supabase_url}/storage/v1/object/{encoded_bucket}/{encoded_path}"

    request = urllib.request.Request(
        upload_url,
        data=data,
        method="POST",
        headers={
            "Authorization": f"Bearer {service_key}",
            "apikey": service_key,
            "Content-Type": content_type,
            "x-upsert": "false",
        },
    )

    try:
        with urllib.request.urlopen(request, timeout=20) as resp:
            if resp.status not in (200, 201):
                raise StorageUploadError("Storage service rejected the uploaded image.")
    except urllib.error.HTTPError as exc:
        logger.warning("Supabase Storage upload failed with HTTP %s.", exc.code)
        raise StorageUploadError(
            "Unable to upload photo to storage. Confirm the bucket exists and credentials are valid."
        ) from None
    except urllib.error.URLError:
        logger.warning("Supabase Storage upload failed due to a network error.")
        raise StorageUploadError("Unable to reach photo storage service. Please try again.") from None

    public_url = f"{supabase_url}/storage/v1/object/public/{encoded_bucket}/{encoded_path}"
    return public_url, storage_path


def delete_repair_photo(storage_path: str) -> None:
    """Best-effort removal of an uploaded object from Supabase Storage."""
    cleaned_path = (storage_path or "").strip().lstrip("/")
    if not cleaned_path:
        return
    try:
        supabase_url, service_key, bucket = _get_storage_config()
    except StorageConfigurationError:
        return

    encoded_bucket = urllib.parse.quote(bucket, safe="")
    encoded_path = urllib.parse.quote(cleaned_path, safe="/")
    delete_url = f"{supabase_url}/storage/v1/object/{encoded_bucket}/{encoded_path}"

    request = urllib.request.Request(
        delete_url,
        method="DELETE",
        headers={
            "Authorization": f"Bearer {service_key}",
            "apikey": service_key,
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=10):
            pass
    except (urllib.error.HTTPError, urllib.error.URLError):
        logger.warning("Failed to delete storage object %s (continuing).", cleaned_path)
