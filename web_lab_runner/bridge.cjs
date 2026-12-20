// The trusted worker retrieves this one fixed HTTPS endpoint; student code has no network egress.
const fs = require('node:fs');
const https = require('node:https');
const {Readable} = require('node:stream');
const {EventEmitter} = require('node:events');
const target = 'https://jsonplaceholder.typicode.com/todos/1';
const response = JSON.parse(fs.readFileSync('/project/api_response.json', 'utf8'));
const body = response.body;
function check(url) { if (String(url) !== target) throw new Error('Only the syllabus API endpoint is permitted.'); }
globalThis.fetch = async (url, opts={}) => { check(url); if (opts.method && opts.method.toUpperCase() !== 'GET') throw new Error('GET only'); return new Response(body, {status: response.status, headers: {'Content-Type':'application/json'}}); };
https.get = (url, opts, cb) => {
  check(url); if (typeof opts === 'function') cb=opts;
  const request = new EventEmitter(); request.end=()=>request;
  queueMicrotask(()=>{const stream=Readable.from([Buffer.from(body)]); stream.statusCode=response.status; stream.headers={'content-type':'application/json'}; if(cb)cb(stream);});
  return request;
};
