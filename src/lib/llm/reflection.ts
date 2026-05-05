import type { GraphNode, LevelEvent } from '../../types'
import { callLLM, isLLMEnabled } from './client'

// ── DeepReflection ────────────────────────────────────────────────────────────

export interface DeepReflection {
  encouragement: string  // 励ましコメント
  achievements: string   // 達成したこと（箇条書き2〜4項目）
  nextActions: string    // 次のアクション（具体的2〜3項目）
  insight: string        // 学びのパターンや気づき（1〜2文）
  growthScore: number    // 成長スコア 1-10
}

const DEEP_FALLBACK: DeepReflection = {
  encouragement: 'コツコツと積み重ねてきた努力が、確かな力になっています。この調子で続けていきましょう。',
  achievements: '・スキルの習得を着実に進めています',
  nextActions: '・引き続き目標に向けて学習を続けましょう',
  insight: '継続的な学習が成長の鍵です。',
  growthScore: 1,
}

function calcGrowthScore(recentLevelEvents: LevelEvent[], nodes: GraphNode[]): number {
  const levelUpCount = recentLevelEvents.length
  const uniqueSkillCount = new Set(recentLevelEvents.map((e) => e.nodeId)).size
  const score = levelUpCount * 2 + uniqueSkillCount * 0.5
  return Math.min(10, Math.max(1, Math.round(score)))
}

function buildGrowthContext(
  nodes: GraphNode[],
  recentLevelEvents: LevelEvent[],
  timeLabel: string,
): string {
  const levelUpItems = recentLevelEvents
    .map((ev) => {
      const node = nodes.find((n) => n.id === ev.nodeId)
      const name = node?.name ?? ev.nodeId
      return `- ${name}: レベル ${ev.fromLevel} → ${ev.toLevel}${ev.note ? `（${ev.note}）` : ''}`
    })
    .join('\n') || '（成長記録なし）'

  const skillNames = nodes
    .filter((n) => n.type === 'skill' && n.level > 0)
    .map((n) => n.name)
    .join('、') || '（なし）'

  const goalNames = nodes
    .filter((n) => n.type === 'goal')
    .map((n) => n.name)
    .join('、') || '（なし）'

  return `この${timeLabel}の成長記録:\n${levelUpItems}\n\n現在習得中のスキル: ${skillNames}\n目標ノード: ${goalNames}`
}

function buildDeepReflectionPrompt(
  nodes: GraphNode[],
  recentLevelEvents: LevelEvent[],
  timeframe: '1week' | '1month'
): string {
  const timeLabel = timeframe === '1week' ? '1週間' : '1ヶ月'
  const context = buildGrowthContext(nodes, recentLevelEvents, timeLabel)

  return `あなたは自己成長をサポートするコーチです。

${context}

以下のJSON形式で返してください。説明や前置きは不要。JSONのみを返してください。

{
  "encouragement": "（100〜200文字の励ましコメント。具体的な成長内容に触れ、前向きで温かいトーン）",
  "achievements": "（達成したことを箇条書きで2〜4項目。各項目を・で始める。レベルアップしたスキルを具体的に列挙）",
  "nextActions": "（次の期間にやることを2〜3項目。各項目を・で始める。目標ノードと現在のスキルギャップから提案）",
  "insight": "（学びのパターンや気づきを1〜2文。例：フロントエンドに集中している、インフラ系が疎かになっている等）"
}`
}

/**
 * より深い振り返りを生成する。
 * growthScore はコード側で計算し、LLM には依頼しない。
 */
export async function generateDeepReflection(
  nodes: GraphNode[],
  recentLevelEvents: LevelEvent[],
  timeframe: '1week' | '1month'
): Promise<DeepReflection> {
  const growthScore = calcGrowthScore(recentLevelEvents, nodes)

  if (!isLLMEnabled() || recentLevelEvents.length === 0) {
    return { ...DEEP_FALLBACK, growthScore }
  }

  try {
    const prompt = buildDeepReflectionPrompt(nodes, recentLevelEvents, timeframe)
    const raw = await callLLM(prompt, 15_000)

    // JSONブロックを抽出
    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return { ...DEEP_FALLBACK, growthScore }

    const parsed = JSON.parse(jsonMatch[0]) as {
      encouragement?: unknown
      achievements?: unknown
      nextActions?: unknown
      insight?: unknown
    }

    return {
      encouragement: typeof parsed.encouragement === 'string' && parsed.encouragement.length >= 10
        ? parsed.encouragement
        : DEEP_FALLBACK.encouragement,
      achievements: typeof parsed.achievements === 'string' && parsed.achievements.length >= 2
        ? parsed.achievements
        : DEEP_FALLBACK.achievements,
      nextActions: typeof parsed.nextActions === 'string' && parsed.nextActions.length >= 2
        ? parsed.nextActions
        : DEEP_FALLBACK.nextActions,
      insight: typeof parsed.insight === 'string' && parsed.insight.length >= 2
        ? parsed.insight
        : DEEP_FALLBACK.insight,
      growthScore,
    }
  } catch {
    return { ...DEEP_FALLBACK, growthScore }
  }
}
