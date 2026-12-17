"""Exercise the real original managed assembly in a browser; no visual claims."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
import json
import sys
from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve()
indices = list(root.rglob('index.html'))
index = next((p for p in indices if (p.parent / '_framework' / 'dotnet.js').exists()), None)
if index is None:
    raise RuntimeError(f'No deployed browser host found under {root}; indices={indices}')
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(index.parent)))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page()
        page.on('console', lambda msg: print('browser:', msg.text))
        page.goto(f'http://127.0.0.1:{server.server_port}/?verify')
        page.wait_for_function('window.SS14_WASM_RESULT || window.SS14_WASM_ERROR', timeout=120000)
        error = page.evaluate('window.SS14_WASM_ERROR')
        if error:
            raise RuntimeError(error)
        result = page.evaluate('window.SS14_WASM_RESULT')
        assert result['assembly'] == 'Content.Shared', result
        assert result['channels'] == 150 and result['maxError'] < .5, result
        assert all(result[k] is True for k in ['conserved', 'quarter', 'immutable', 'standardPressure']), result
        print(json.dumps(result, indent=2))
        assert result['client'] == dict(content='Content.Client', engine='Robust.Client', palette='Content.Client')
        page.locator('[data-name="OptionsButton"]').click(timeout=10000)
        assert page.get_by_role('tab').count() == 6
        page.keyboard.press('Escape')
        assert page.get_by_role('dialog').count() == 0
        browser.close()
finally:
    server.shutdown()
