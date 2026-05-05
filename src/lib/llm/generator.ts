import { callLLM } from './client'
import { COMMON_SKILL_NAMES, findCommonSkillByName } from '../../data/commonSkills'
import type { NodeType, EdgeType } from '../../types'

interface GeneratedNode {
  type: NodeType
  name: string
  description: string
  tags: string[]
  level: number
  intensity: number
  mbtiDimension?: string | null
  isCommon?: boolean
  commonSkillId?: string | null
}

interface GeneratedEdge {
  sourceIndex: number
  targetIndex: number
  type: EdgeType
  weight: number
  label?: string
}

export interface GeneratedTree {
  nodes: GeneratedNode[]
  edges: GeneratedEdge[]
}

function buildSystemPrompt(): string {
  const commonSkillList = COMMON_SKILL_NAMES.join('、')
  return `あなたはスキルツリー生成AIです。
ユーザーの入力（Q&A回答または経歴テキスト）を分析し、そのスキルセットとMBTI特性を可視化するグラフデータをJSON形式で出力してください。

# 出力形式
必ずJSONのみを返してください。説明文・マークダウン・コードブロックは不要です。

{
  "nodes": [
    {
      "type": "trait|skill|learning|goal|challenge",
      "name": "ノード名（短く具体的に）",
      "description": "説明（50字以内）",
      "tags": ["タグ1", "タグ2"],
      "level": 0-5,
      "intensity": 1-5,
      "mbtiDimension": "extraversion|intuition|thinking|judging|null",
      "isCommon": true|false,
      "commonSkillId": "スキルIDまたはnull"
    }
  ],
  "edges": [...]
}

# ノードタイプの定義
- trait: 本人の特性・気質・MBTIに関連する傾向（必ずmbtiDimensionを設定する）
- skill: 具体的なスキル・技術（例: TypeScript, システム設計）
- learning: 学習中または習得したいこと
- goal: 達成したい目標
- challenge: 克服すべき課題

# MBTI次元の定義（traitノードに設定）
- extraversion: 社交性・外向性・コミュニケーション → E傾向
- intuition: 抽象思考・革新性・ビジョン → N傾向
- thinking: 論理思考・分析力・客観性 → T傾向
- judging: 計画性・組織力・決断力 → J傾向
- traitノード以外はmbtiDimensionをnullにする

# 一般スキル vs 独自スキルの分類ルール
以下は「一般スキル」として広く認知されているスキルのリストです:
${commonSkillList}

- skillまたはlearningノードが上記リストに一致または非常に近い場合: isCommon=true
- 上記リストにないスキル（個人の独自経験・特殊なスキル・ニッチな技術）: isCommon=false
- goal/challenge/traitノードは常にisCommon=false
- isCommon=trueの場合、最も近いスキル名をcommonSkillIdフィールドに入れる（例: "lang-typescript"）

# エッジタイプの定義
- leverages: 特性がスキルを活かす
- strengthens: スキルがスキルを強化する
- prerequisite: 前提条件
- contributes_to: 目標への貢献
- addresses: 課題への対処
- derives_from: 学習から派生

# ルール
- ノード数: 10〜20個
- trait: 4〜8個（各MBTI次元に少なくとも1個）
- skill: 3〜8個、learning: 2〜4個、goal: 1〜3個、challenge: 1〜3個
- エッジ数: 8〜20個（意味のある関係のみ）
- level: 現在の習熟度（0=未経験, 5=エキスパート）
- intensity: 特性の強さ（1=弱め, 5=非常に強い）
- sourceIndex/targetIndexはnodesの0始まりインデックス`
}

export async function generateSkillTree(userInput: string): Promise<GeneratedTree> {
  const prompt = `${buildSystemPrompt()}\n\n# ユーザー入力\n${userInput}`

  const raw = await callLLM(prompt, 30_000)

  const jsonMatch = raw.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('LLMからJSONが返されませんでした')

  const parsed = JSON.parse(jsonMatch[0]) as GeneratedTree

  if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
    throw new Error('不正なJSON構造です')
  }

  // LLMが判定しなかった場合のフォールバック: 名前ベースで一般スキル照合
  for (const node of parsed.nodes) {
    if (node.type === 'skill' || node.type === 'learning') {
      if (node.isCommon === undefined) {
        const match = findCommonSkillByName(node.name)
        node.isCommon = !!match
        if (match) node.commonSkillId = match.id
      }
    } else {
      node.isCommon = false
    }
  }

  return parsed
}

export function assignPositions(nodes: GeneratedNode[]): { x: number; y: number }[] {
  const typeOrder: NodeType[] = ['goal', 'trait', 'skill', 'learning', 'challenge']
  const groups: Record<NodeType, number[]> = {
    goal: [], trait: [], skill: [], learning: [], challenge: [],
  }

  nodes.forEach((n, i) => {
    if (groups[n.type]) groups[n.type].push(i)
    else groups['skill'].push(i)
  })

  const positions: { x: number; y: number }[] = new Array(nodes.length)

  const yByType: Record<NodeType, number> = {
    goal: -350,
    trait: -150,
    skill: 50,
    learning: 250,
    challenge: 450,
  }

  typeOrder.forEach((type) => {
    const indices = groups[type]
    if (!indices.length) return
    const totalWidth = (indices.length - 1) * 200
    indices.forEach((idx, i) => {
      positions[idx] = {
        x: -totalWidth / 2 + i * 200,
        y: yByType[type],
      }
    })
  })

  return positions
}
