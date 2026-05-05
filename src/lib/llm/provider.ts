import { createAnthropic } from '@ai-sdk/anthropic'
import { createOpenAI } from '@ai-sdk/openai'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import type { LLMProvider } from '../../types'

/**
 * Vercel AI SDK のモデルインスタンスを返す。
 *
 * 注意: generateText はサーバーサイドのみ対応。
 * ブラウザ環境では型定義の参照用として使用し、
 * 実際のAPI呼び出しは src/lib/llm/client.ts の callLLM を使うこと。
 */
export function getModel() {
  const provider = (import.meta.env.VITE_LLM_PROVIDER as LLMProvider) ?? 'none'

  switch (provider) {
    case 'claude': {
      const anthropic = createAnthropic({ apiKey: import.meta.env.VITE_ANTHROPIC_API_KEY })
      return anthropic('claude-haiku-4-5-20251001')
    }
    case 'openai': {
      const openai = createOpenAI({ apiKey: import.meta.env.VITE_OPENAI_API_KEY })
      return openai('gpt-4o-mini')
    }
    case 'gemini': {
      const google = createGoogleGenerativeAI({ apiKey: import.meta.env.VITE_GOOGLE_API_KEY })
      return google(import.meta.env.VITE_GEMINI_MODEL ?? 'gemini-2.0-flash')
    }
    case 'ollama': {
      const ollama = createOpenAICompatible({
        name: 'ollama',
        baseURL: import.meta.env.VITE_OLLAMA_BASE_URL ?? 'http://localhost:11434',
      })
      return ollama(import.meta.env.VITE_OLLAMA_MODEL ?? 'qwen2.5:7b')
    }
    default:
      return null
  }
}

export function isLLMEnabled(): boolean {
  return import.meta.env.VITE_LLM_PROVIDER !== 'none'
}
