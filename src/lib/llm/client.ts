const PROVIDER = import.meta.env.VITE_LLM_PROVIDER as string

/**
 * 各プロバイダーの API を直接 fetch で呼び出す薄いラッパー。
 * Vercel AI SDK の generateText はサーバーサイド専用のため、
 * ブラウザ（Vite SPA）では raw fetch を使用する。
 */
export async function callLLM(prompt: string, timeoutMs = 10_000): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    if (PROVIDER === 'gemini') {
      const model = import.meta.env.VITE_GEMINI_MODEL ?? 'gemini-2.0-flash'
      const apiKey = import.meta.env.VITE_GOOGLE_API_KEY
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      )
      if (!res.ok) throw new Error(`Gemini API error: ${res.status}`)
      const data = await res.json()
      return data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    }

    if (PROVIDER === 'claude') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': import.meta.env.VITE_ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 1024,
          messages: [{ role: 'user', content: prompt }],
        }),
      })
      if (!res.ok) throw new Error(`Claude API error: ${res.status}`)
      const data = await res.json()
      return data.content?.[0]?.text ?? ''
    }

    if (PROVIDER === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'gpt-4.1-mini',
          messages: [{ role: 'user', content: prompt }],
        }),
      })
      if (!res.ok) throw new Error(`OpenAI API error: ${res.status}`)
      const data = await res.json()
      return data.choices?.[0]?.message?.content ?? ''
    }

    if (PROVIDER === 'ollama') {
      const baseURL = import.meta.env.VITE_OLLAMA_BASE_URL ?? 'http://localhost:11434'
      const model = import.meta.env.VITE_OLLAMA_MODEL ?? 'qwen2.5:7b'
      const res = await fetch(`${baseURL}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          prompt,
          stream: false,
        }),
      })
      if (!res.ok) throw new Error(`Ollama API error: ${res.status}`)
      const data = await res.json()
      return data.response ?? ''
    }

    return ''
  } finally {
    clearTimeout(timer)
  }
}

export function isLLMEnabled(): boolean {
  return PROVIDER !== 'none' && PROVIDER !== undefined && PROVIDER !== ''
}
