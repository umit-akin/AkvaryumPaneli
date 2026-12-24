"""Home Assistant-backed preferences for Ümit's Lovelace panels."""
import logging
import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.storage import Store

from .repository import PanelError, Repository

DOMAIN = "umit_panel_ayarlar"
CONFIG_SCHEMA = cv.empty_config_schema(DOMAIN)
_LOGGER = logging.getLogger(__name__)


async def async_setup(hass, config):
    """Load the persistent settings before enabling WebSocket commands."""
    repo = Repository(Store(hass, 1, DOMAIN, private=True, atomic_writes=True))
    try:
        await repo.load()
    except Exception:
        _LOGGER.exception("Panel ayar deposu okunamadı; mevcut dosya korunuyor")
        return False
    hass.data[DOMAIN] = repo
    for handler in (ws_get, ws_set, ws_reset):
        websocket_api.async_register_command(hass, handler)
    return True


@websocket_api.websocket_command({
    vol.Required("type"): DOMAIN + "/get",
    vol.Required("key"): str,
    vol.Optional("known_revision"): vol.All(int, vol.Range(min=0)),
})
@websocket_api.async_response
async def ws_get(hass, connection, msg):
    try:
        result = await hass.data[DOMAIN].get(msg["key"], msg.get("known_revision"))
        connection.send_result(msg["id"], result)
    except PanelError as exc:
        connection.send_error(msg["id"], exc.code, str(exc))


async def _write(hass, connection, msg, settings):
    if not connection.user.is_admin:
        connection.send_error(msg["id"], "unauthorized", "Ayarları yalnızca Home Assistant yöneticisi değiştirebilir.")
        return
    try:
        result = await hass.data[DOMAIN].write(msg["key"], msg["expected_revision"], settings)
    except PanelError as exc:
        connection.send_error(msg["id"], exc.code, str(exc))
    except Exception:
        _LOGGER.exception("Panel ayarları diske kaydedilemedi")
        connection.send_error(msg["id"], "storage_error", "Home Assistant ayarları diske kaydedemedi.")
    else:
        connection.send_result(msg["id"], result)


@websocket_api.websocket_command({
    vol.Required("type"): DOMAIN + "/set",
    vol.Required("key"): str,
    vol.Required("expected_revision"): vol.All(int, vol.Range(min=0)),
    vol.Required("settings"): dict,
})
@websocket_api.async_response
async def ws_set(hass, connection, msg):
    await _write(hass, connection, msg, msg["settings"])


@websocket_api.websocket_command({
    vol.Required("type"): DOMAIN + "/reset",
    vol.Required("key"): str,
    vol.Required("expected_revision"): vol.All(int, vol.Range(min=0)),
})
@websocket_api.async_response
async def ws_reset(hass, connection, msg):
    await _write(hass, connection, msg, None)
