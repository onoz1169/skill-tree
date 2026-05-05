import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { LLMProvider } from '../../types'

function getInitialProvider(): LLMProvider {
  const envProvider = import.meta.env.VITE_LLM_PROVIDER as string | undefined
  const valid: LLMProvider[] = ['claude', 'openai', 'gemini', 'ollama', 'none']
  if (envProvider && valid.includes(envProvider as LLMProvider)) {
    return envProvider as LLMProvider
  }
  return 'none'
}

function getInitialModel(): string {
  return (import.meta.env.VITE_LLM_MODEL as string | undefined) ?? ''
}

function getInitialOllamaBaseUrl(): string {
  return (
    (import.meta.env.VITE_OLLAMA_BASE_URL as string | undefined) ??
    'http://localhost:11434'
  )
}

export const VALID_MBTI_TYPES = [
  'INTJ','INTP','ENTJ','ENTP',
  'INFJ','INFP','ENFJ','ENFP',
  'ISTJ','ISFJ','ESTJ','ESFJ',
  'ISTP','ISFP','ESTP','ESFP',
] as const

export type MBTIType = (typeof VALID_MBTI_TYPES)[number]

interface SettingsState {
  llmProvider: LLMProvider
  llmModel: string
  ollamaBaseUrl: string
  manualMBTIType: MBTIType | null  // ユーザーが手動設定したMBTIタイプ
}

interface SettingsActions {
  setLLMProvider: (provider: LLMProvider) => void
  setLLMModel: (model: string) => void
  setOllamaBaseUrl: (url: string) => void
  setManualMBTIType: (type: MBTIType | null) => void
}

type SettingsStore = SettingsState & SettingsActions

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      llmProvider: getInitialProvider(),
      llmModel: getInitialModel(),
      ollamaBaseUrl: getInitialOllamaBaseUrl(),
      manualMBTIType: null,

      setLLMProvider: (provider) => set({ llmProvider: provider }),
      setLLMModel: (model) => set({ llmModel: model }),
      setOllamaBaseUrl: (url) => set({ ollamaBaseUrl: url }),
      setManualMBTIType: (type) => set({ manualMBTIType: type }),
    }),
    {
      name: 'skill-tree-settings',
    },
  ),
)
