// Minimal MCP stdio client to smoke-test the server: initialize, list tools,
// then exercise list_docs, search_docs, and get_doc.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const server = spawn('node', [join(__dirname, '..', 'src', 'index.js')], {
  stdio: ['pipe', 'pipe', 'inherit'],
});

let buf = '';
const pending = new Map();
server.stdout.on('data', (chunk) => {
  buf += chunk.toString();
  let nl;
  while ((nl = buf.indexOf('\n')) !== -1) {
    const line = buf.slice(0, nl).trim();
    buf = buf.slice(nl + 1);
    if (!line) continue;
    const msg = JSON.parse(line);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  }
});

let id = 0;
function rpc(method, params) {
  const msgId = ++id;
  return new Promise((resolve) => {
    pending.set(msgId, resolve);
    server.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: msgId, method, params }) + '\n');
  });
}
function notify(method, params) {
  server.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
}

const first = (r) => r.result.content[0].text;

const init = await rpc('initialize', {
  protocolVersion: '2024-11-05',
  capabilities: {},
  clientInfo: { name: 'smoke', version: '1.0.0' },
});
console.log('INIT server:', init.result.serverInfo);
notify('notifications/initialized', {});

const tools = await rpc('tools/list', {});
console.log('\nTOOLS:', tools.result.tools.map((t) => t.name).join(', '));

const ls = await rpc('tools/call', { name: 'list_docs', arguments: { section: 'reference', filter: 'hyper' } });
console.log('\n--- list_docs(reference, "hyper") ---\n' + first(ls).slice(0, 600));

const se = await rpc('tools/call', { name: 'search_docs', arguments: { query: 'connect peers by topic hyperswarm', limit: 3 } });
console.log('\n--- search_docs ---\n' + first(se).slice(0, 700));

const gd = await rpc('tools/call', { name: 'get_doc', arguments: { path: 'workers' } });
console.log('\n--- get_doc("workers") head ---\n' + first(gd).slice(0, 400));

const bad = await rpc('tools/call', { name: 'get_doc', arguments: { path: 'nonexistent-thing' } });
console.log('\n--- get_doc(bad) ---\n' + first(bad).slice(0, 200));

server.kill();
process.exit(0);
