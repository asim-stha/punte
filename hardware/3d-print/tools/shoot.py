import asyncio, sys
from playwright.async_api import async_playwright
VIEWS = sys.argv[1:]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 1200, 'height': 900})
        for v in VIEWS:
            await pg.goto(f'http://localhost:8765/print3d/render/view.html?v={v}')
            await pg.wait_for_function("document.title === 'done'", timeout=60000)
            await pg.screenshot(path=f'/home/claude/print3d/render/{v}.png')
        await b.close()
asyncio.run(main())
