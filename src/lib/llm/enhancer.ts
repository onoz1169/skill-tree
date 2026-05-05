import type { GraphNode, Suggestion } from '../../types'
import { callLLM, isLLMEnabled } from './client'

interface EnhanceInput {
  suggestions: Suggestion[]
  nodes: GraphNode[]
  userContext?: string
}

interface LLMEnhanceResponse {
  suggestions: Array<{
    nodeId: string
    reason: string
  }>
}

function buildEnhancePrompt(input: EnhanceInput): string {
  const { suggestions, nodes, userContext } = input

  const traitNodes = nodes.filter((n) => n.type === 'trait')
  const skillNodes = nodes.filter((n) => n.type === 'skill')

  const traitList = traitNodes
    .map((n) => `- ${n.name}（強度: ${n.intensity}/5）`)
    .join('\n') || '（なし）'

  const skillList = skillNodes
    .map((n) => `- ${n.name}（レベル: ${n.level}/5）`)
    .join('\n') || '（なし）'

  const suggestionItems = suggestions
    .map((s) => {
      const node = nodes.find((n) => n.id === s.nodeId)
      const name = node?.name ?? s.nodeId
      return `- ID: ${s.nodeId} | 名前: ${name} | 理由: ${s.reason} | スコア: ${s.score.toFixed(2)}`
    })
    .join('\n') || '（なし）'

  const contextSection = userContext
    ? `\n追加コンテキスト:\n${userContext}\n`
    : ''

  return `あなたは自己成長をサポートするコーチです。
${contextSection}
ユーザーの特性:
${traitList}

現在のスキル:
${skillList}

学習示唆候補:
${suggestionItems}

各示唆について、なぜその学習がこのユーザーに特に効果的かを1〜2文で具体的に説明してください。
JSONで返してください: {"suggestions": [{"nodeId": "...", "reason": "..."}]}`
}

function parseEnhanceResponse(raw: string): LLMEnhanceResponse | null {
  // コードブロックを除去して JSON を抽出
  const cleaned = raw
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim()

  // JSON オブジェクト部分を正規表現で抽出
  const match = cleaned.match(/\{[\s\S]*\}/)
  if (!match) return null

  try {
    const parsed = JSON.parse(match[0]) as LLMEnhanceResponse
    if (!Array.isArray(parsed.suggestions)) return null
    return parsed
  } catch {
    return null
  }
}

/**
 * 学習示唆候補を LLM で強化し、ユーザー固有の説明を付与する。
 * LLM が無効またはエラー時は元の suggestions をそのまま返す。
 */
export async function enhanceSuggestionsWithLLM(input: EnhanceInput): Promise<Suggestion[]> {
  if (!isLLMEnabled() || input.suggestions.length === 0) {
    return input.suggestions
  }

  try {
    const prompt = buildEnhancePrompt(input)
    const raw = await callLLM(prompt, 10_000)

    if (!raw) return input.suggestions

    const parsed = parseEnhanceResponse(raw)
    if (!parsed) return input.suggestions

    // LLM の回答を元の suggestions にマージ
    const reasonMap = new Map(parsed.suggestions.map((s) => [s.nodeId, s.reason]))

    return input.suggestions.map((s) => {
      const enhanced = reasonMap.get(s.nodeId)
      return enhanced ? { ...s, llmEnhanced: enhanced } : s
    })
  } catch {
    // タイムアウト・ネットワークエラー等はフォールバック
    return input.suggestions
  }
}
