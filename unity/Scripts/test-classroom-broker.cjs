// A loopback-only MQTT/WebSocket test broker, never bundled with the app.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { WebSocketServer } = require('ws');
const server = new WebSocketServer({ host: '127.0.0.1', port: 18894, maxPayload: 65536 });
const peers = new Map();
const packet = (header, body) => {
  const length = []; let n = body.length;
  do { let value = n % 128; n = Math.floor(n / 128); if (n) value |= 128; length.push(value); } while (n);
  return Buffer.concat([Buffer.from([header, ...length]), body]);
};
server.on('connection', socket => {
  const state = { pending: Buffer.alloc(0), topics: new Set() }; peers.set(socket, state);
  socket.on('close', () => peers.delete(socket));
  socket.on('error', () => {});
  socket.on('message', chunk => {
    state.pending = Buffer.concat([state.pending, Buffer.from(chunk)]);
    while (state.pending.length >= 2) {
      let pos = 1, length = 0, multiplier = 1, value;
      do { if (pos >= state.pending.length) return; value = state.pending[pos++]; length += (value & 127) * multiplier; multiplier *= 128; if (pos > 5) return socket.close(); } while (value & 128);
      if (length > 65536) return socket.close();
      if (state.pending.length < pos + length) return;
      const header = state.pending[0], body = state.pending.subarray(pos, pos + length);
      state.pending = state.pending.subarray(pos + length);
      switch (header >> 4) {
        case 1: socket.send(packet(0x20, Buffer.from([0, 0]))); break;
        case 8: {
          const size = body.readUInt16BE(2); state.topics.add(body.subarray(4, 4 + size).toString());
          socket.send(packet(0x90, Buffer.from([body[0], body[1], 0]))); break;
        }
        case 3: {
          const size = body.readUInt16BE(0), topic = body.subarray(2, 2 + size).toString();
          for (const [peer, recipient] of peers) if (recipient.topics.has(topic) && peer.readyState === 1) peer.send(packet(0x30, body));
          break;
        }
        case 12: socket.send(Buffer.from([0xd0, 0])); break;
        case 14: socket.close(); break;
      }
    }
  });
});
server.on('listening', async () => {
  console.log('Loopback MQTT test broker ready');
  // Run the existing browser student's actual relay and validation code.
  const NativeWebSocket = globalThis.WebSocket;
  globalThis.WebSocket = class extends NativeWebSocket {
    constructor(url, protocol) { super('ws://127.0.0.1:18894/mqtt', protocol); }
  };
  const web = path.resolve(__dirname, '../../web/dist');
  const { roomFromClassCode } = await import(pathToFileURL(path.join(web, 'brain-pairing.js')));
  const { connectStudent, validSelection } = await import(pathToFileURL(path.join(web, 'brain-class.js')));
  const pairing = await roomFromClassCode('ABCDEF0123456789');
  const ids = new Set(Array.from({ length: 437 }, (_, i) => i));
  await connectStudent({ ...pairing, onStatus() {}, onSelection(message) {
    if (!validSelection(message, ids) || message.revision !== 5 || message.ids?.join(',') !== '220,221') return;
    fs.writeFileSync(path.resolve(__dirname, '../Reports/classroom-native-to-web.json'), JSON.stringify({
      passed: true, existingWebStudentCode: true, nativeCiphertextDeliveredAndDecrypted: true,
      selectedIds: message.ids, loopbackOnly: true, publicBrokerReachabilityVerified: false
    }, null, 2) + '\n');
    console.log('Native selection received and validated by existing web student');
  }});
});
setTimeout(() => process.exit(0), 300000);
