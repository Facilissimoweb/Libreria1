import type { IncomingMessage, ServerResponse } from 'node:http';

const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const MAX_BODY_BYTES = 100 * 1024;
const MAX_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 8_000;

interface ChatRequest extends IncomingMessage {
  body?: unknown;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const sendJson = (response: ServerResponse, status: number, data: unknown) => {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(data));
};

const readRequestBody = async (request: ChatRequest): Promise<unknown> => {
  if (request.body !== undefined) return request.body;

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of request) {
    const data = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += data.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      throw new Error('La richiesta supera il limite consentito.');
    }
    chunks.push(data);
  }

  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
};

const validateMessages = (input: unknown): ChatMessage[] | null => {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_MESSAGES) return null;

  const messages: ChatMessage[] = [];
  for (const item of input) {
    if (
      !item
      || (item.role !== 'user' && item.role !== 'assistant')
      || typeof item.content !== 'string'
      || item.content.trim().length === 0
      || item.content.length > MAX_MESSAGE_LENGTH
    ) {
      return null;
    }
    messages.push({ role: item.role, content: item.content });
  }

  while (messages[0]?.role === 'assistant') messages.shift();
  return messages.length > 0 && messages[messages.length - 1].role === 'user' ? messages : null;
};

export default async function handler(request: ChatRequest, response: ServerResponse) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return sendJson(response, 405, { error: 'Metodo non consentito.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return sendJson(response, 503, { error: 'La chat non è configurata: manca GEMINI_API_KEY nelle variabili server.' });
  }

  let body: unknown;
  try {
    body = await readRequestBody(request);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Corpo della richiesta non valido.';
    const status = message.includes('limite') ? 413 : 400;
    return sendJson(response, status, { error: message });
  }

  if (!body || typeof body !== 'object') {
    return sendJson(response, 400, { error: 'Richiesta chat non valida.' });
  }

  const requestData = body as { messages?: unknown; systemPrompt?: unknown };
  const messages = validateMessages(requestData.messages);
  if (!messages || typeof requestData.systemPrompt !== 'string' || requestData.systemPrompt.length > 5_000) {
    return sendJson(response, 400, { error: 'Messaggi della chat non validi.' });
  }

  try {
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: requestData.systemPrompt }]
          },
          contents: messages.map(message => ({
            role: message.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: message.content }]
          })),
          generationConfig: { maxOutputTokens: 1024 }
        })
      }
    );

    const data = await upstream.json();
    if (!upstream.ok) {
      const providerMessage = data.error?.message;
      const status = upstream.status === 429 ? 429 : 502;
      return sendJson(response, status, {
        error: typeof providerMessage === 'string'
          ? providerMessage
          : `Gemini ha risposto con errore HTTP ${upstream.status}.`
      });
    }

    const text = data.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || '')
      .join('')
      .trim();

    if (!text) {
      return sendJson(response, 502, { error: 'Gemini non ha restituito una risposta testuale.' });
    }

    return sendJson(response, 200, { text });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Errore di connessione a Gemini.';
    return sendJson(response, 502, { error: message });
  }
}
