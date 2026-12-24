// Stands in for the download server in test/windows-update.ps1.  "key" prints a throwaway public and private key.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createHash, createPrivateKey, generateKeyPairSync, sign } from 'node:crypto';
if (process.argv[2] === 'key') { const k = generateKeyPairSync('ec', { namedCurve: 'P-256' }); console.log(k.publicKey.export({ format: 'der', type: 'spki' }).toString('base64') + ' ' + k.privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64')); process.exit(); }
const f = process.argv[2], name = path.basename(f), body = fs.readFileSync(f), version = name.replace(/HuntPDF-(.*)-Windows.*/, '$1');
const m = { version, files: [{ name, size: body.length, sha256: createHash('sha256').update(body).digest('hex') }] };
m.sig = sign('sha256', Buffer.from(['huntpdf-update-1', version, `${name} ${body.length} ${m.files[0].sha256}`].join('\n')), { key: createPrivateKey({ key: Buffer.from(process.env.HUNTPDF_UPDATE_KEY, 'base64'), format: 'der', type: 'pkcs8' }), dsaEncoding: 'ieee-p1363' }).toString('base64');
const list = JSON.stringify(m);
http.createServer((q, r) => { console.log('feed', q.url); if (q.url === '/latest.json') r.end(list); else if (q.url === '/' + name) { r.writeHead(200, { 'content-length': body.length }); r.end(body); } else r.writeHead(404).end(); }).listen(8099, '127.0.0.1');
