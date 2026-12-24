"""Revisioned persistent panel settings; independent of HA for unit tests."""
import asyncio
import json

PREFIXES = ("akvaryum-panel-v21:", "isi-paneli-v1:", "ha-kapi-pencere-v1:")
MAX_PROFILE = 3 * 1024 * 1024
MAX_TOTAL = 24 * 1024 * 1024
MAX_KEYS = 150


class PanelError(Exception):
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code


def validate_key(key):
    if not isinstance(key, str) or len(key) > 512 or not any(
        key.startswith(p) and len(key) > len(p) for p in PREFIXES
    ) or any(ord(c) < 32 for c in key):
        raise PanelError("invalid_key", "Geçersiz panel kayıt anahtarı.")
    return key


def encoded_size(data):
    try:
        return len(json.dumps(data, ensure_ascii=False, allow_nan=False).encode("utf-8"))
    except (TypeError, ValueError, RecursionError, UnicodeError) as exc:
        raise PanelError("invalid_settings", "Ayarlar JSON biçiminde olmalı.") from exc


class Repository:
    def __init__(self, store):
        self.store = store
        self.profiles = {}
        self.lock = asyncio.Lock()

    async def load(self):
        data = await self.store.async_load()
        if data is not None:
            if not isinstance(data, dict) or not isinstance(data.get("profiles"), dict):
                raise ValueError("Invalid panel settings store")
            self.profiles = data["profiles"]

    async def get(self, key, known_revision=None):
        validate_key(key)
        async with self.lock:
            row = self.profiles.get(key, {"revision": 0, "settings": None})
            rev = row["revision"]
            result = {"revision": rev, "found": row["settings"] is not None}
            if rev == known_revision:
                result["unchanged"] = True
            else:
                result["settings"] = row["settings"]
            return result

    async def write(self, key, expected_revision, settings):
        validate_key(key)
        if settings is not None and (not isinstance(settings, dict) or encoded_size(settings) > MAX_PROFILE):
            raise PanelError("too_large", "Bir panelin ayarları en fazla 3 MB olabilir.")
        async with self.lock:
            old = self.profiles.get(key, {"revision": 0})
            if old["revision"] != expected_revision:
                raise PanelError("conflict", "Ayarlar başka bir oturumda değişti. Menüyü kapatıp yeniden açın.")
            row = {"revision": old["revision"] + 1, "settings": settings}
            new = {**self.profiles, key: row}
            if len(new) > MAX_KEYS or encoded_size(new) > MAX_TOTAL:
                raise PanelError("too_large", "Panel ayar deposu dolu. Kullanılmayan görselleri kaldırın.")
            # Await the atomic disk write before changing the in-memory copy or acknowledging.
            await self.store.async_save({"profiles": new})
            self.profiles = new
            return {"revision": row["revision"], "found": settings is not None}
