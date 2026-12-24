"""Test persistence with a fake disk store, independent of HA installation."""
import asyncio
import importlib.util
import json
import tempfile
from pathlib import Path

module_path = Path(__file__).resolve().parents[1] / "custom_components/umit_panel_ayarlar/repository.py"
spec = importlib.util.spec_from_file_location("panel_repository", module_path)
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

class Disk:
    def __init__(self, path):
        self.path = path
        self.fail = False

    async def async_load(self):
        return json.loads(self.path.read_text()) if self.path.exists() else None

    async def async_save(self, data):
        if self.fail:
            raise OSError("disk offline")
        self.path.write_text(json.dumps(data))

async def main():
    with tempfile.TemporaryDirectory(dir=Path(__file__).resolve().parent) as folder:
        disk = Disk(Path(folder) / "store.json")
        key = "akvaryum-panel-v21:salon"
        data = {"background":"test","uploads":[{"src":"data:image/jpeg;base64,AAAA"}]}
        one = m.Repository(disk)
        await one.load()
        assert (await one.get(key))["revision"] == 0
        assert (await one.write(key, 0, data))["revision"] == 1
        two = m.Repository(disk)
        await two.load()
        assert (await two.get(key))["settings"] == data
        assert (await two.get(key, 1))["unchanged"] is True
        results = await asyncio.gather(two.write(key, 1, {"a":1}), two.write(key, 1, {"b":2}), return_exceptions=True)
        assert sum(isinstance(r, m.PanelError) and r.code == "conflict" for r in results) == 1
        assert (await two.get(key))["revision"] == 2
        disk.fail = True
        try: await two.write(key, 2, {"a":3})
        except OSError: pass
        else: raise AssertionError("Failed storage was acknowledged")
        assert (await two.get(key))["revision"] == 2
        disk.fail = False
        await two.write(key, 2, None)
        three = m.Repository(disk)
        await three.load()
        assert (await three.get(key)) == {"revision":3,"found":False,"settings":None}
        for bad in ("../../x", "ha-kapi-pencere-v1:", "isi-paneli-v1:\x00"):
            try: await three.get(bad)
            except m.PanelError: pass
            else: raise AssertionError("Invalid key accepted")
        try: await three.write(key, 3, {"huge":"x" * (m.MAX_PROFILE + 1)})
        except m.PanelError as exc: assert exc.code == "too_large"
        else: raise AssertionError("Large profile accepted")
    print("Repository: disk restart, write conflict, failed write, reset, limits OK")

asyncio.run(main())
