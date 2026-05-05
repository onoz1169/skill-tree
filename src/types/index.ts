export type NodeType = 'trait' | 'skill' | 'learning' | 'goal' | 'challenge'

export type EdgeType =
  | 'leverages'      // 特性がスキルを活かす
  | 'strengthens'    // スキルがスキルを強化する
  | 'prerequisite'   // 前提条件
  | 'contributes_to' // 目標への貢献
  | 'addresses'      // 課題への対処
  | 'derives_from'   // 学習から派生

export interface GraphNode {
  id: string
  type: NodeType
  name: string
  description: string
  tags: string[]
  level: number      // 0-5 習熟度
  intensity: number  // 1-5 強度（特性のみ）
  color?: string     // カスタムカラー
  position: { x: number; y: number }
  createdAt: string
  updatedAt: string
  metadata: Record<string, unknown>
}

export interface GraphEdge {
  id: string
  source: string
  target: string
  type: EdgeType
  weight: number  // 1-3
  label?: string
  createdAt: string
}

export interface LevelEvent {
  nodeId: string
  fromLevel: number
  toLevel: number
  note: string
  createdAt: string
}

export interface Suggestion {
  nodeId: string
  score: number
  category: 'strength_leverage' | 'challenge_solve' | 'goal_path'
  reason: string
  llmEnhanced?: string
}

// ---------------------------------------------------------------------------
// 特性タイプシステム (traitTypes.ts と組み合わせて使う)
// ---------------------------------------------------------------------------
import type { TraitTypeId } from '../lib/traitTypes'

/**
 * GraphNode の metadata に保存される追加フィールド
 * metadata は Record<string, unknown> のままなので、
 * アクセス時は NodeMetadata にキャストして利用する。
 */
export interface NodeMetadata {
  traitType?: TraitTypeId        // MBTIのどの次元に属するか（traitノード用）
  affinityCost?: number          // 習得コスト倍率
  primaryTraitType?: TraitTypeId // ユーザーの主要タイプ（traitノードのみ）
  isCommon?: boolean             // 一般スキル = true / 独自スキル = false
  commonSkillId?: string         // 一般スキルのID（commonSkills.tsのid）
}

export type LLMProvider = 'claude' | 'openai' | 'gemini' | 'ollama' | 'none'

export interface LLMConfig {
  provider: LLMProvider
  model: string
  baseUrl?: string  // Ollama用
  apiKey?: string
}
