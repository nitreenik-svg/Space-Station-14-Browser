"""Run a local-only original server and read its public status through the browser relay."""
import asyncio
import tempfile
from pathlib import Path
from aiohttp import web
from playwright.async_api import async_playwright
from local_bridge import application


async def check(root):
    runner = web.AppRunner(application(root, 1212, 8140))
    await runner.setup()
    await web.TCPSite(runner, '127.0.0.1', 8140).start()
    server = await asyncio.create_subprocess_exec(
        'dotnet', 'run', '--no-build', '-c', 'Release', '--project', 'Content.Server', '--',
        '--cvar', 'net.bindto=127.0.0.1', '--cvar', 'status.bind=127.0.0.1:1212',
        '--cvar', 'status.enabled=true', '--cvar', 'hub.advertise=false',
        '--cvar', 'net.port=1212', '--cvar', 'game.hostname=BrowserIntegration',
        cwd=Path(__file__).resolve().parents[1]/'original/space-station-14')
    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch()
            page = await browser.new_page()
            await page.goto('http://127.0.0.1:8140/')
            for _ in range(120):
                if server.returncode is not None:
                    raise RuntimeError(f'Server exited with {server.returncode}')
                data = await page.evaluate("async () => {const r=await fetch('/status');return r.ok?await r.json():null}")
                if data and data['name']=='BrowserIntegration' and data['players']==0:
                    print('Browser received live vanilla status:',data)
                    return
                await asyncio.sleep(1)
            raise TimeoutError('No matching vanilla status received')
    finally:
        if server.returncode is None:
            server.terminate()
            await server.wait()
        await runner.cleanup()


with tempfile.TemporaryDirectory() as folder:
    root = Path(folder)
    (root/'_framework').mkdir()
    (root/'_framework/dotnet.js').touch()
    (root/'index.html').write_text('<!doctype html><title>Status check</title>')
    asyncio.run(check(root))
