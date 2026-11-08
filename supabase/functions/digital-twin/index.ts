import { systemPrompt } from './prompt.ts';

const allowedOrigins = new Set([
  'https://jingyiz613.github.io',
  'http://localhost:8000',
  'http://127.0.0.1:8000',
]);

Deno.serve(async request => {
  const origin = request.headers.get('Origin') ?? '';
  if (!allowedOrigins.has(origin)) return new Response(null, { status: 403 });

  const cors = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, apikey',
    Vary: 'Origin',
  };
  const json = (body, status = 200) => Response.json(body, { status, headers: cors });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  let payload;
  try {
    const body = await request.text();
    if (body.length > 40000) return json({ error: 'Request too large' }, 413);
    payload = JSON.parse(body);
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  const question = payload?.question;
  const history = payload?.history;
  if (typeof question !== 'string' || !question.trim() || question.length > 500 ||
      !Array.isArray(history) || history.length > 4) {
    return json({ error: 'Invalid question or history' }, 400);
  }
  const messages = [{ role: 'system', content: systemPrompt }];
  for (const turn of history) {
    if (typeof turn?.question !== 'string' || turn.question.length > 500 ||
        typeof turn?.reply !== 'string' || turn.reply.length > 1000) {
      return json({ error: 'Invalid history' }, 400);
    }
    messages.push({ role: 'user', content: turn.question });
    // The browser supplies history. Treat it as untrusted context.
    messages.push({ role: 'user', content: '访客提供的上一轮回复摘录，仅用于理解追问：' + turn.reply });
  }
  messages.push({ role: 'user', content: question.trim() });

  const apiKey = Deno.env.get('DASHSCOPE_API_KEY');
  const workspace = Deno.env.get('DASHSCOPE_WORKSPACE_ID');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!apiKey || !workspace || !/^[a-z0-9-]+$/i.test(workspace) || !supabaseUrl || !serviceKey) {
    return json({ error: 'Chat is not configured' }, 503);
  }

  try {
    const quota = await fetch(supabaseUrl + '/rest/v1/rpc/claim_digital_twin_request', {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: 'Bearer ' + serviceKey,
        'Content-Type': 'application/json',
      },
      body: '{}',
      signal: AbortSignal.timeout(4000),
    });
    if (!quota.ok) return json({ error: 'Chat quota unavailable' }, 503);
    if (await quota.json() !== true) return json({ error: 'Daily chat limit reached' }, 429);

    const response = await fetch(
      'https://' + workspace + '.cn-beijing.maas.aliyuncs.com/compatible-mode/v1/chat/completions',
      {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'qwen3.8-flash',
          messages,
          enable_thinking: false,
          max_tokens: 300,
        }),
        signal: AbortSignal.timeout(18000),
      },
    );
    if (!response.ok) {
      console.error('DashScope HTTP status', response.status);
      return json({ error: 'Model request failed' }, 502);
    }
    const result = await response.json();
    const reply = result.choices?.[0]?.message?.content;
    if (typeof reply !== 'string' || !reply.trim()) return json({ error: 'Empty model reply' }, 502);
    return json({ reply: reply.trim().slice(0, 1000) });
  } catch {
    return json({ error: 'Chat temporarily unavailable' }, 502);
  }
});
