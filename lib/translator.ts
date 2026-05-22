import { Settings, TranslationRequest, TranslationResult } from './types';

const SYSTEM_PROMPT = `You are a professional translator. Translate the user's content from {source} to {target}.
Rules:
- Preserve all Markdown formatting (headings, links, bold, italic, code blocks, images)
- Preserve all URLs and image references exactly as-is
- Translate naturally, not word-by-word; maintain the original tone and style
- For technical terms, provide the translation with the original in parentheses on first use
- Output ONLY the translated content, no explanations`;

export async function translate(
  request: TranslationRequest,
  settings: Settings
): Promise<TranslationResult> {
  const systemPrompt = SYSTEM_PROMPT
    .replace('{source}', request.sourceLanguage)
    .replace('{target}', request.targetLanguage);

  const content = await callLLM(
    settings,
    systemPrompt,
    request.markdown
  );

  return {
    translatedMarkdown: content,
    provider: settings.llmProvider,
    model: settings.llmModel,
  };
}

async function callLLM(
  settings: Settings,
  systemPrompt: string,
  userContent: string
): Promise<string> {
  switch (settings.llmProvider) {
    case 'claude':
      return callClaude(settings, systemPrompt, userContent);
    case 'openai':
      return callOpenAI(settings, systemPrompt, userContent);
    case 'custom':
      return callCustom(settings, systemPrompt, userContent);
    default:
      throw new Error(`Unknown provider: ${settings.llmProvider}`);
  }
}

async function callClaude(
  settings: Settings,
  systemPrompt: string,
  userContent: string
): Promise<string> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': settings.llmApiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: settings.llmModel,
      max_tokens: 8192,
      system: systemPrompt,
      messages: [{ role: 'user', content: userContent }],
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Claude API error (${response.status}): ${error}`);
  }

  const data = await response.json();
  return data.content[0].text;
}

async function callOpenAI(
  settings: Settings,
  systemPrompt: string,
  userContent: string
): Promise<string> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.llmApiKey}`,
    },
    body: JSON.stringify({
      model: settings.llmModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
      max_tokens: 8192,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error (${response.status}): ${error}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

async function callCustom(
  settings: Settings,
  systemPrompt: string,
  userContent: string
): Promise<string> {
  const baseUrl = settings.llmBaseUrl?.replace(/\/$/, '') || '';
  if (!baseUrl) throw new Error('Custom provider requires llmBaseUrl');

  const response = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.llmApiKey}`,
    },
    body: JSON.stringify({
      model: settings.llmModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
      max_tokens: 8192,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Custom API error (${response.status}): ${error}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}
