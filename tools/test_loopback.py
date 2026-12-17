"""Exercise the transport in Chromium with a local UDP echo server."""
import asyncio
import shutil
import socket
import tempfile
from pathlib import Path

from aiohttp import ClientSession, WSServerHandshakeError, web
from playwright.async_api import async_playwright
from local_bridge import application


class Echo(asyncio.DatagramProtocol):
    def connection_made(self, transport):
        self.transport = transport
        self.peers = set()

    def datagram_received(self, data, addr):
        self.peers.add(addr)
        self.transport.sendto(data, addr)


async def check(root):
    loop = asyncio.get_running_loop()
    udp, echo = await loop.create_datagram_endpoint(Echo, local_addr=("127.0.0.1", 0))
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        port = listener.getsockname()[1]
        base = f"http://127.0.0.1:{port}"
        runner = web.AppRunner(application(root, udp.get_extra_info("sockname")[1], port))
        await runner.setup()
        await web.SockSite(runner, listener).start()
        try:
            async with ClientSession() as session:
                for origin, query in [('https://example.org', ''), (base, '?target=localhost')]:
                    try:
                        await session.ws_connect(base + '/transport' + query, origin=origin)
                    except WSServerHandshakeError as error:
                        assert error.status == (400 if query else 403)
                    else:
                        raise AssertionError("Invalid request accepted")
            async with async_playwright() as p:
                browser = await p.chromium.launch()
                page = await browser.new_page()
                await page.goto(base)
                results = await asyncio.wait_for(page.evaluate("""async () => {
                  const {connectLocal} = await import('/transport.js');
                  return Promise.all([7, 191].map(id => new Promise((resolve,reject) => {
                    const sizes = [1, 256, 1400, 4096];
                    let count = 0;
                    const link = connectLocal(bytes => {
                      if (bytes.length !== sizes[count] ||
                          bytes.some((x,i) => x !== ((id+i)&255))) reject(Error('payload'));
                      if (++count === sizes.length) link.close();
                    }, code => resolve([code,count]));
                    link.ready.then(() => {
                      for (const size of sizes)
                        if (!link.send(Uint8Array.from({length:size},(_,i)=>id+i))) reject(Error('send'));
                    }).catch(reject);
                  })));
                }"""), timeout=15)
                assert results == [[1000, 4], [1000, 4]], results
                assert len(echo.peers) == 2
                print("PASS: eight binary datagrams, two isolated peers, origin and destination checks")
                await browser.close()
        finally:
            await runner.cleanup()
            udp.close()


with tempfile.TemporaryDirectory() as folder:
    root = Path(folder)
    (root / "_framework").mkdir()
    (root / "_framework/dotnet.js").touch()
    (root / "index.html").write_text("<!doctype html><title>Transport test</title>")
    shutil.copy(Path(__file__).resolve().parents[1] / "browser-host/wwwroot/transport.js", root)
    asyncio.run(check(root))
