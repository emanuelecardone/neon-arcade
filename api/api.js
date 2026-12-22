const groqEndpoint = 'https://api.groq.com/openai/v1/chat/completions';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({ error: 'GROQ_API_KEY is not configured.' });
  }

  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'A JSON request body is required.' });
  }

  try {
    const groqResponse = await fetch(groqEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(req.body),
      signal: AbortSignal.timeout(25_000),
    });

    const result = await groqResponse.json();
    return res.status(groqResponse.status).json(result);
  } catch (error) {
    console.error('Groq chat completion failed.', error);
    return res.status(502).json({ error: 'The Groq request could not be completed.' });
  }
}