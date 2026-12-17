"""Serve a published client and forward binary frames to one loopback UDP server."""
import argparse
import asyncio
import socket
from pathlib import Path

from aiohttp import ClientError, ClientSession, ClientTimeout, WSMsgType, web

MAX_PACKET = 65507


def application(root, game_port, http_port):
    root = root.resolve(strict=True)
    if not (root / "index.html").is_file() or not (root / "_framework/dotnet.js").is_file():
        raise ValueError("Expected the published browser-client wwwroot directory")
    host = f"127.0.0.1:{http_port}"
    app = web.Application()
    slots = asyncio.Semaphore(8)

    async def bridge(request):
        if request.host != host or request.headers.get("Origin") != "http://" + host:
            raise web.HTTPForbidden()
        if request.query_string:
            raise web.HTTPBadRequest()
        if slots.locked():
            raise web.HTTPServiceUnavailable()
        async with slots:
            ws = web.WebSocketResponse(max_msg_size=MAX_PACKET, compress=False, heartbeat=20)
            await ws.prepare(request)
            loop = asyncio.get_running_loop()
            with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as udp:
                udp.setblocking(False)
                udp.connect(("127.0.0.1", game_port))

                async def receive():
                    while True:
                        data = await loop.sock_recv(udp, MAX_PACKET)
                        await ws.send_bytes(data)

                async def transmit():
                    async for msg in ws:
                        if msg.type != WSMsgType.BINARY:
                            await ws.close(code=1003)
                            return
                        await loop.sock_sendall(udp, msg.data)

                tasks = [asyncio.create_task(fn()) for fn in (receive, transmit)]
                try:
                    await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
                finally:
                    for task in tasks:
                        task.cancel()
                    results = await asyncio.gather(*tasks, return_exceptions=True)
                    failed = any(isinstance(result, Exception) for result in results)
                    await ws.close(code=1011 if failed else 1000)
            return ws

    async def index(request):
        return web.FileResponse(root / "index.html")

    async def status(request):
        if request.host != host or request.headers.get("Origin", "http://"+host) != "http://"+host:
            raise web.HTTPForbidden()
        try:
            async with ClientSession(timeout=ClientTimeout(total=3)) as session:
                async with session.get(f"http://127.0.0.1:{game_port}/status", allow_redirects=False) as response:
                    if response.status != 200:
                        raise web.HTTPBadGateway()
                    data = await response.json(content_type=None)
                    if not isinstance(data, dict) or not isinstance(data.get("name"), str) or type(data.get("players")) is not int:
                        raise web.HTTPBadGateway()
                    return web.json_response(data, headers={"Cache-Control": "no-store"})
        except (ClientError, ValueError, asyncio.TimeoutError):
            raise web.HTTPServiceUnavailable() from None

    app.router.add_get("/status", status)
    app.router.add_get("/transport", bridge)
    app.router.add_get("/", index)
    app.router.add_static("/", root, show_index=False, follow_symlinks=False)
    return app


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("root", type=Path)
    parser.add_argument("--game-port", default=1212, type=int)
    parser.add_argument("--http-port", default=8140, type=int)
    args = parser.parse_args()
    web.run_app(application(args.root, args.game_port, args.http_port),
                host="127.0.0.1", port=args.http_port)
