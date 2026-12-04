import asyncio
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:8100/game/index.html"

async def state(pg):
    return await pg.evaluate("""() => ({
        phase: window.__light.phase,
        stage: window.__light.run?.stage?.id,
        chain: window.__light.run?.chain?.map(c => c.word) ?? [],
        required: window.__light.run?.required,
        left: window.__light.run ? 26 - window.__light.run.burned.size : null,
        score: window.__light.run?.score,
        typed: window.__light.typed,
        feedback: document.getElementById('feedback').textContent,
        time: Math.round(window.__light.run?.time ?? 0),
    })""")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        pg = await b.new_page(viewport={"width": 1280, "height": 720})
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)))
        await pg.goto(BASE, wait_until="networkidle")
        await pg.wait_for_timeout(400)

        s = await state(pg)
        print("boot:", s["phase"], "stage", s["stage"], "| sheet visible:", await pg.evaluate("document.getElementById('sheet').classList.contains('on')"))

        # Start: Enter on the how-to-play sheet.
        await pg.keyboard.press("Enter")
        await pg.wait_for_timeout(150)
        s = await state(pg)
        print("started:", s["phase"], "stage", s["stage"], "time", s["time"], "| first word free:", s["required"])

        # Backspace works on the typed word.
        await pg.keyboard.type("abcd")
        await pg.keyboard.press("Backspace")
        s = await state(pg)
        assert s["typed"] == "abc", s
        # Refusal: a non-word leaves the chain alone and says why.
        await pg.keyboard.press("Backspace"); await pg.keyboard.press("Backspace"); await pg.keyboard.press("Backspace")
        await pg.keyboard.type("zzz")
        await pg.keyboard.press("Enter")
        s = await state(pg)
        print("refusal:", s["feedback"], "| chain still", len(s["chain"]))
        assert len(s["chain"]) == 0 and "ZZZ" in s["feedback"], s

        # Play every stage out through the hint, which proposes a word the rules accept.
        stages_seen = []
        run_totals = []
        for _ in range(400):
            s = await state(pg)
            if s["phase"] != "play":
                if s["phase"] in ("cleared", "complete"):
                    stages_seen.append(s["stage"])
                    print(f"stage {s['stage']} cleared · score {s['score']} · letters left {s['left']} · phase {s['phase']}")
                    if s["phase"] == "complete":
                        total = await pg.evaluate("window.__light.tally")
                        run_totals.append(total)
                        print(f"  run complete · total {total['score']} · stars {total['stars']} · stages {len(total['stages'])}")
                    await pg.keyboard.press("Enter")
                    await pg.wait_for_timeout(120)
                    s2 = await state(pg)
                    if s2["phase"] == "play":
                        print(f"  -> stage {s2['stage']} begins, min length enforced, fresh alphabet ({s2['left']} letters)")
                    continue
                print("run ended:", s["phase"], s["feedback"])
                break
            await pg.evaluate("window.__light.run.hints = 5")
            await pg.keyboard.press("h")
            s = await state(pg)
            if not s["typed"]:
                print("no hint available:", s["feedback"])
                break
            await pg.keyboard.press("Enter")
            await pg.wait_for_timeout(40)

        s = await state(pg)
        print("stages cleared:", stages_seen, "| final phase:", s["phase"], "| chain:", s["chain"])

        # Esc pauses, Enter resumes without losing the chain.
        await pg.keyboard.press("Enter")   # back into a playing stage if the run ended
        await pg.wait_for_timeout(100)
        before = await state(pg)
        await pg.keyboard.press("Escape")
        mid = await state(pg)
        paused_sheet = await pg.evaluate("document.getElementById('sheet').classList.contains('on')")
        await pg.keyboard.press("Enter")
        after = await state(pg)
        print("esc:", mid["phase"], "sheet", paused_sheet, "| resumed:", after["phase"], "same chain:", after["chain"] == before["chain"])

        print("page errors:", errors)
        await b.close()

asyncio.run(main())
