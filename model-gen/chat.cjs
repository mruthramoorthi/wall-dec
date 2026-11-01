#!/usr/bin/env node
/**
 * Wall-Dec ERP - Interactive Copilot CLI
 * Connects directly to the AI ERP Connector API (MySQL DB + Ollama Model)
 * 
 * Usage:
 *   node chat.cjs
 *   or: ./chat.cjs
 */

const readline = require('readline');
const http = require('http');

const API_PORT = 5005;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: '\x1b[36mWall-Dec Copilot >>> \x1b[0m'
});

console.log('\x1b[32m' + '='.repeat(60) + '\x1b[0m');
console.log('\x1b[1m\x1b[32m  WALL-DEC ERP - AI COPILOT (LIVE DATABASE CONNECTED)\x1b[0m');
console.log('\x1b[32m' + '='.repeat(60) + '\x1b[0m');
console.log('Ask anything about screens, procedures, or live numbers:');
console.log(' - "how many cash in hand we have today?"');
console.log(' - "what the total no of stock today?"');
console.log(' - "how to make entry in customer master?"');
console.log('Type \x1b[33mexit\x1b[0m or \x1b[33mquit\x1b[0m to close.\n');

rl.prompt();

rl.on('line', (line) => {
  const query = line.trim();
  if (!query) {
    rl.prompt();
    return;
  }

  if (query.toLowerCase() === 'exit' || query.toLowerCase() === 'quit' || query.toLowerCase() === '/bye') {
    console.log('\x1b[33mGoodbye!\x1b[0m');
    process.exit(0);
  }

  process.stdout.write('\x1b[90mThinking with live ERP data...\x1b[0m\r');

  const postData = JSON.stringify({ question: query });
  const req = http.request({
    hostname: 'localhost',
    port: API_PORT,
    path: '/api/ask',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    },
    timeout: 30000
  }, (res) => {
    let raw = '';
    res.on('data', chunk => raw += chunk);
    res.on('end', () => {
      // Clear thinking line
      process.stdout.write(' '.repeat(40) + '\r');
      try {
        const json = JSON.parse(raw);
        console.log(`\n\x1b[1m\x1b[34mCopilot:\x1b[0m\n${json.answer || json.response || 'No response.'}\n`);
      } catch (err) {
        console.log(`\n\x1b[31mError parsing response:\x1b[0m ${raw}\n`);
      }
      rl.prompt();
    });
  });

  req.on('error', (err) => {
    process.stdout.write(' '.repeat(40) + '\r');
    console.log(`\n\x1b[31mConnection Error:\x1b[0m Is the connector running? (${err.message})\n`);
    rl.prompt();
  });

  req.write(postData);
  req.end();
});
