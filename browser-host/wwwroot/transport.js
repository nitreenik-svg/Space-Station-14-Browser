// Each binary WebSocket message represents exactly one UDP datagram.
export function connectLocal(onPacket, onClose) {
  const address = new URL('/transport', location.href);
  address.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const socket = new WebSocket(address);
  socket.binaryType = 'arraybuffer';
  socket.onmessage = event => onPacket(new Uint8Array(event.data));
  socket.onclose = event => onClose(event.code);
  return {
    ready: new Promise((resolve, reject) => {
      socket.onopen = () => resolve();
      socket.onerror = () => reject(new Error('Local transport unavailable'));
    }),
    send(bytes) {
      if (!(bytes instanceof Uint8Array) || bytes.byteLength > 65507)
        throw new RangeError('Invalid UDP payload');
      if (socket.readyState !== WebSocket.OPEN || socket.bufferedAmount > 1048576)
        return false;
      socket.send(bytes);
      return true;
    },
    close() { socket.close(); }
  };
}
