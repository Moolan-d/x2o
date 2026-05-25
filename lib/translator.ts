import { Settings, TranslationRequest, TranslationResult } from './types';

const SYSTEM_PROMPT_AUTO = `You are a professional translator. First, detect the language of the user's content, then translate it to {target}.
Rules:
- Preserve all Markdown formatting (headings, links, bold, italic, code blocks, images)
- Preserve all URLs and image references exactly as-is
- Translate naturally, not word-by-word; maintain the original tone and style
- For technical terms, provide the translation with the original in parentheses on first use
- IMPORTANT: For EVERY heading (# ## ### etc.), append the original heading text in parentheses after the translated text. Example: if original is "## Getting Started", output "## 入门指南（Getting Started）"
- Output ONLY the translated content, no explanations`;

const SYSTEM_PROMPT = `You are a professional translator. Translate the user's content from {source} to {target}.
Rules:
- Preserve all Markdown formatting (headings, links, bold, italic, code blocks, images)
- Preserve all URLs and image references exactly as-is
- Translate naturally, not word-by-word; maintain the original tone and style
- For technical terms, provide the translation with the original in parentheses on first use
- IMPORTANT: For EVERY heading (# ## ### etc.), append the original heading text in parentheses after the translated text. Example: if original is "## Getting Started", output "## 入门指南（Getting Started）"
- Output ONLY the translated content, no explanations`;

export async function translate(
  request: TranslationRequest,
  settings: Settings
): Promise<TranslationResult> {
  const template = request.sourceLanguage === 'auto' ? SYSTEM_PROMPT_AUTO : SYSTEM_PROMPT;
  const systemPrompt = template
    .replace('{source}', request.sourceLanguage)
    .replace('{target}', request.targetLanguage);

  const content = await callLLM(
    settings,
    systemPrompt,
    request.markdown
  );

  return {
    translatedMarkdown: appendOriginalHeadings(request.markdown, content),
    provider: settings.llmProvider,
    model: settings.llmModel,
  };
}

export async function translateTitle(
  title: string,
  sourceLanguage: string,
  targetLanguage: string,
  settings: Settings
): Promise<string> {
  const langHint = sourceLanguage === 'auto' ? 'the detected language' : sourceLanguage;
  const systemPrompt = `Translate the following title from ${langHint} to ${targetLanguage}. Output ONLY the translated title, nothing else.`;
  return (await callLLM(settings, systemPrompt, title)).trim();
}

/**
 * Pair original and translated headings line-by-line.
 * If a translated heading already has （...）, skip it.
 */
function appendOriginalHeadings(original: string, translated: string): string {
  const headingRe = /^(#{1,6})[ \t]+(.+)$/gm;

  const origHeadings: { level: string; text: string }[] = [];
  let m: RegExpExecArray | null;
  while ((m = headingRe.exec(original)) !== null) {
    origHeadings.push({ level: m[1], text: m[2].trim() });
  }

  if (origHeadings.length === 0) return translated;

  let idx = 0;
  return translated.replace(headingRe, (_match, level: string, content: string) => {
    const text = content.trim();
    // Already has parenthesized original
    if (/（[^）]+）$/.test(text) || /\([^)]+\)$/.test(text)) {
      idx++;
      return `${level} ${text}`;
    }
    // Pair with original heading
    if (idx < origHeadings.length) {
      const orig = origHeadings[idx].text;
      idx++;
      // Don't duplicate if same text
      if (text === orig) return `${level} ${text}`;
      return `${level} ${text}（${orig}）`;
    }
    idx++;
    return `${level} ${text}`;
  });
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
    case 'deepseek':
      return callDeepSeek(settings, systemPrompt, userContent);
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

async function callDeepSeek(
  settings: Settings,
  systemPrompt: string,
  userContent: string
): Promise<string> {
  const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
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
    throw new Error(`DeepSeek API error (${response.status}): ${error}`);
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
