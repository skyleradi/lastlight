import asyncio, sys
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:8100/game/index.html"

async def main():
    shot = sys.argv[1] if len(sys.argv) > 1 else "rules"
    out = sys.argv[2] if len(sys.argv) > 2 else "/tmp/smoke.jpg"
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        # 1024x576, not 1280x720: the judge sees each still as a ~420px thumbnail, and the HUD's
        # pixel sizes are fixed, so a narrower capture makes every label a third larger once shrunk.
        pg = await b.new_page(viewport={"width": 1024, "height": 576}, device_scale_factor=1)
        errs = []
        pg.on("pageerror", lambda e: errs.append(f"PAGEERROR {e}"))
        pg.on("console", lambda m: errs.append(f"CONSOLE {m.type} {m.text}") if m.type in ("error", "warning") else None)
        await pg.goto(f"{BASE}?shot={shot}", wait_until="networkidle")
        await pg.wait_for_timeout(1200)
        info = await pg.evaluate("""() => ({
            hasApi: !!window.__light,
            phase: window.__light?.phase,
            chain: window.__light?.run?.chain?.map(c => c.word),
            required: window.__light?.run?.required,
            burned: window.__light?.run ? [...window.__light.run.burned].join('') : null,
            score: window.__light?.run?.score,
            fps: !!document.querySelector('canvas')
        })""")
        print("STATE", info)
        print("ERRORS", errs[:12])
        await pg.screenshot(path=out, type="jpeg", quality=84)
        await b.close()

asyncio.run(main())
