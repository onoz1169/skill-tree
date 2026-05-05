import type { GraphNode } from '../types'

// 4軸 MBTI 次元 (E/I, N/S, T/F, J/P の "正" 側)
export const TRAIT_TYPE_IDS = [
  'extraversion',
  'intuition',
  'thinking',
  'judging',
] as const

export type TraitTypeId = (typeof TRAIT_TYPE_IDS)[number]

export interface TraitTypeConfig {
  id: TraitTypeId
  ja: string
  axis: string        // "E / I" のような軸表示
  highPole: string    // 高スコア側のラベル (E, N, T, J)
  lowPole: string     // 低スコア側のラベル (I, S, F, P)
  description: string
  lowDescription: string
  color: string
  lightColor: string
  darkColor: string
  keywords: string[]
}

export const TRAIT_TYPES: Record<TraitTypeId, TraitTypeConfig> = {
  extraversion: {
    id: 'extraversion',
    ja: '外向 / 内向',
    axis: 'E / I',
    highPole: 'E',
    lowPole: 'I',
    description: '社交的・行動的・外部からエネルギーを得る',
    lowDescription: '内省的・集中力・内部からエネルギーを得る',
    color: '#f59e0b',
    lightColor: '#fde68a',
    darkColor: '#78350f',
    keywords: ['社交性', 'コミュニケーション', 'リーダーシップ', 'エネルギッシュ'],
  },
  intuition: {
    id: 'intuition',
    ja: '直感 / 感覚',
    axis: 'N / S',
    highPole: 'N',
    lowPole: 'S',
    description: '概念・パターン・未来の可能性を重視する',
    lowDescription: '実践・具体・現在の事実を重視する',
    color: '#8b5cf6',
    lightColor: '#c4b5fd',
    darkColor: '#4c1d95',
    keywords: ['抽象思考', '革新', 'ビジョン', '概念設計'],
  },
  thinking: {
    id: 'thinking',
    ja: '思考 / 感情',
    axis: 'T / F',
    highPole: 'T',
    lowPole: 'F',
    description: '論理・客観・分析で意思決定する',
    lowDescription: '価値観・共感・人への影響で意思決定する',
    color: '#3b82f6',
    lightColor: '#93c5fd',
    darkColor: '#1e3a8a',
    keywords: ['論理思考', '分析', '批判的思考', '客観性'],
  },
  judging: {
    id: 'judging',
    ja: '計画 / 柔軟',
    axis: 'J / P',
    highPole: 'J',
    lowPole: 'P',
    description: '計画的・決断力・構造化を好む',
    lowDescription: '柔軟・適応力・オープンエンドを好む',
    color: '#10b981',
    lightColor: '#6ee7b7',
    darkColor: '#065f46',
    keywords: ['計画性', '目標管理', '組織力', '決断力'],
  },
}

// MBTI 16タイプ定義
export const MBTI_16_TYPES: Record<string, { name: string; ja: string; description: string; color: string }> = {
  INTJ: { name: 'INTJ', ja: '建築家', description: '想像力豊かで戦略的な思考者。すべての計画に対応策を持つ', color: '#6366f1' },
  INTP: { name: 'INTP', ja: '論理学者', description: '革新的な発明家。知識への飽くなき渇望を持つ', color: '#8b5cf6' },
  ENTJ: { name: 'ENTJ', ja: '指揮官', description: '大胆で想像力豊か。強い意志で道を切り開くリーダー', color: '#f43f5e' },
  ENTP: { name: 'ENTP', ja: '討論者', description: '知的好奇心旺盛なデビルズアドボケイト', color: '#f97316' },
  INFJ: { name: 'INFJ', ja: '提唱者', description: '静かな洞察力を持つ理想主義者。疲れを知らない理想の追求者', color: '#10b981' },
  INFP: { name: 'INFP', ja: '仲介者', description: '詩的で親切な利他主義者。善の可能性を常に求める', color: '#34d399' },
  ENFJ: { name: 'ENFJ', ja: '主人公', description: 'カリスマ的な感化力を持つリーダー。聴衆を魅了する', color: '#f59e0b' },
  ENFP: { name: 'ENFP', ja: '運動家', description: '熱狂的・創造的・社交的。常に笑顔で励ます自由人', color: '#fbbf24' },
  ISTJ: { name: 'ISTJ', ja: '管理者', description: '実用的で事実を重視する信頼の柱', color: '#3b82f6' },
  ISFJ: { name: 'ISFJ', ja: '擁護者', description: '非常に献身的で思いやりがある守護者', color: '#60a5fa' },
  ESTJ: { name: 'ESTJ', ja: '幹部', description: '優秀な管理者。物事や人を管理する能力に長ける', color: '#0ea5e9' },
  ESFJ: { name: 'ESFJ', ja: '領事官', description: '非常に気を配り社交的。常に他者を助けようとする', color: '#22d3ee' },
  ISTP: { name: 'ISTP', ja: '巨匠', description: '大胆で実践的な実験者。あらゆるツールを使いこなす', color: '#a78bfa' },
  ISFP: { name: 'ISFP', ja: '冒険家', description: '柔軟で魅力的なアーティスト。常に探求している', color: '#c084fc' },
  ESTP: { name: 'ESTP', ja: '起業家', description: 'スマートでエネルギッシュな知覚者。大いに危険を楽しむ', color: '#fb7185' },
  ESFP: { name: 'ESFP', ja: 'エンターテイナー', description: '自発的でエネルギッシュ。人生はショーだと知っている', color: '#f472b6' },
}

/**
 * スコアから4文字MBTIタイプを導出
 * 各次元のスコアが0より大きければ「高スコア側」のポールを採用
 * スコアが0なら「低スコア側」デフォルト (I/S/F/P)
 */
export function deriveMBTIType(scores: Record<TraitTypeId, number>): string {
  const e = scores.extraversion > 0 ? 'E' : 'I'
  const n = scores.intuition > 0 ? 'N' : 'S'
  const t = scores.thinking > 0 ? 'T' : 'F'
  const j = scores.judging > 0 ? 'J' : 'P'
  return `${e}${n}${t}${j}`
}

/**
 * ユーザーの「主要次元」= 最も高スコアの TraitTypeId
 */
export function computeUserPrimaryType(traitNodes: GraphNode[]): TraitTypeId | null {
  const scores = computeTypeScores(traitNodes)
  let maxScore = 0
  let primary: TraitTypeId | null = null

  for (const typeId of TRAIT_TYPE_IDS) {
    if (scores[typeId] > maxScore) {
      maxScore = scores[typeId]
      primary = typeId
    }
  }
  return primary
}

/**
 * 各MBTI次元のスコア集計
 * trait ノードの metadata.traitType を参照し intensity で加算
 */
export function computeTypeScores(traitNodes: GraphNode[]): Record<TraitTypeId, number> {
  const scores: Record<TraitTypeId, number> = {
    extraversion: 0,
    intuition: 0,
    thinking: 0,
    judging: 0,
  }

  for (const node of traitNodes) {
    if (node.type !== 'trait') continue
    const typeId =
      (node.metadata.primaryTraitType as TraitTypeId | undefined) ??
      (node.metadata.traitType as TraitTypeId | undefined)

    if (!typeId || !TRAIT_TYPE_IDS.includes(typeId)) continue
    scores[typeId] += node.intensity
  }

  return scores
}

/**
 * 2つのMBTI次元間の相性（同次元=1.0、異次元=1.3 のコスト倍率）
 * Big Five 六角形距離の代わりにシンプルなバイナリ判定
 */
export function affinityCost(
  userPrimaryType: TraitTypeId,
  skillType: TraitTypeId,
): number {
  return userPrimaryType === skillType ? 1.0 : 1.3
}

// colorUtils.ts との互換性のために残す（距離は 0 か 1 のみ）
export function hexDistance(a: TraitTypeId, b: TraitTypeId): 0 | 1 | 2 | 3 {
  return a === b ? 0 : 1
}
