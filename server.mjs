import { createServer } from 'node:http';

const port = Number(process.env['API_PORT'] ?? 3001);
const maxBodyBytes = 8_000;
const requestWindowMs = 60_000;
const maxRequestsPerWindow = 20;
const recentRequests = new Map();

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(JSON.stringify(payload));
}

function errorWithStatus(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function readJson(request) {
  const chunks = [];
  let bytes = 0;

  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > maxBodyBytes) {
      throw errorWithStatus(413, 'Request is too large.');
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw errorWithStatus(400, 'Request must contain valid JSON.');
  }
}

function validateCompletionBody(value) {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    typeof value.model === 'string' &&
    Array.isArray(value.messages) &&
    value.messages.length > 0 &&
    value.messages.length <= 10 &&
    value.messages.every(
      (message) =>
        message &&
        ['system', 'user', 'assistant'].includes(message.role) &&
        typeof message.content === 'string' &&
        message.content.length <= 2_000,
    )
  );
}

function isRateLimited(request) {
  const address = request.socket.remoteAddress ?? 'unknown';
  const now = Date.now();
  const activeRequests = (recentRequests.get(address) ?? []).filter(
    (timestamp) => now - timestamp < requestWindowMs,
  );

  if (activeRequests.length >= maxRequestsPerWindow) {
    recentRequests.set(address, activeRequests);
    return true;
  }

  activeRequests.push(now);
  recentRequests.set(address, activeRequests);
  return false;
}

async function handleChat(request, response) {
  if (request.url?.split('?')[0] !== '/api/api') {
    sendJson(response, 404, { error: 'Not found.' });
    return;
  }

  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    sendJson(response, 405, { error: 'Method not allowed.' });
    return;
  }

  if (isRateLimited(request)) {
    sendJson(response, 429, { error: 'Too many requests. Please wait a moment.' });
    return;
  }

  const apiKey = process.env['GROQ_API_KEY']?.trim();
  if (!apiKey) {
    sendJson(response, 503, {
      error: 'The game assistant is not configured. Set GROQ_API_KEY in the server environment.',
    });
    return;
  }

  const body = await readJson(request);
  if (!validateCompletionBody(body)) {
    sendJson(response, 400, { error: 'Request must contain a valid chat completion body.' });
    return;
  }

  const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25_000),
  });

  const result = await groqResponse.json();
  sendJson(response, groqResponse.status, result);
}

const server = createServer((request, response) => {
  if (request.method === 'GET' && request.url === '/health') {
    sendJson(response, 200, { status: 'ok' });
    return;
  }

  void handleChat(request, response).catch((error) => {
    console.error('Game assistant request failed.', error);
    if (!response.headersSent) {
      sendJson(
        response,
        Number.isInteger(error?.status) ? error.status : 502,
        { error: 'The game assistant is temporarily unavailable.' },
      );
    } else {
      response.destroy();
    }
  });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Game assistant API listening on http://127.0.0.1:${port}`);
});
