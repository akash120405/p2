const systemPrompt = `You are Reality Check, a cautious field-operations copilot. Answer only from the provided task context. Be concise, operational, and explicit about missing evidence. Never make professional, medical, legal, financial, engineering, or safety decisions; route those conclusions to a qualified reviewer. The user may write in English, Hindi, or Hinglish. Respond in the user's language where practical.`;

function safeReply(message, context) {
  const normalized = String(message || '').toLowerCase();
  if (normalized.includes('recapture') || normalized.includes('evidence') || normalized.includes('photo')) {
    return 'Recapture Photo 03 in daylight. The safety label is blurred at 42% confidence, so the installation date remains unresolved.';
  }
  if (normalized.includes('review') || normalized.includes('handover') || normalized.includes('block')) {
    return `Handover is ${context.openIssues ? 'blocked by 1 unresolved issue' : 'ready for review'}. Verify the safety date, then generate the dossier for the expert reviewer.`;
  }
  if (normalized.includes('summary') || normalized.includes('summar')) {
    return `Task is ${context.completion}% complete with ${context.evidence} linked observations. Site identity and power/network are supported; the safety label still needs a clear image.`;
  }
  return 'The next best action is to recapture the safety label, then review the linked evidence before handover.';
}

function buildPrompt(message, context) {
  return `${systemPrompt}\n\nTask context:\n${JSON.stringify(context, null, 2)}\n\nUser request:\n${message}`;
}

async function askOpenAI(message, context) {
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      input: buildPrompt(message, context),
      max_output_tokens: 180,
    }),
  });
  if (!response.ok) throw new Error(`OpenAI responded ${response.status}`);
  const data = await response.json();
  return data.output_text || data.output?.flatMap((item) => item.content || []).map((item) => item.text).filter(Boolean).join(' ');
}

async function askGemini(message, context) {
  const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: buildPrompt(message, context) }] }] }),
  });
  if (!response.ok) throw new Error(`Gemini responded ${response.status}`);
  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.map((part) => part.text).filter(Boolean).join(' ');
}

async function askAnthropic(message, context) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-3-haiku-20240307',
      max_tokens: 180,
      system: systemPrompt,
      messages: [{ role: 'user', content: `Context: ${JSON.stringify(context)}\n\nRequest: ${message}` }],
    }),
  });
  if (!response.ok) throw new Error(`Anthropic responded ${response.status}`);
  const data = await response.json();
  return data.content?.map((item) => item.text).filter(Boolean).join(' ');
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { message, context = {} } = req.body || {};
  if (!message || typeof message !== 'string') return res.status(400).json({ error: 'A message is required.' });

  try {
    let reply;
    let source = 'task-rules';
    if (process.env.OPENAI_API_KEY) {
      reply = await askOpenAI(message, context);
      source = 'vercel-ai';
    } else if (process.env.GEMINI_API_KEY) {
      reply = await askGemini(message, context);
      source = 'vercel-ai';
    } else if (process.env.ANTHROPIC_API_KEY) {
      reply = await askAnthropic(message, context);
      source = 'vercel-ai';
    }
    return res.status(200).json({ reply: reply || safeReply(message, context), source });
  } catch (error) {
    return res.status(200).json({ reply: safeReply(message, context), source: 'task-rules', note: 'AI provider unavailable; returned a safe rule-based response.' });
  }
};

