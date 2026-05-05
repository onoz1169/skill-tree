import type { GraphNode, GraphEdge } from '../../types'
import { callLLM, isLLMEnabled } from './client'
import { MBTI_16_TYPES } from '../traitTypes'
import { MBTI_AFFINITY } from './mbtiAffinity'

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export type RecommendationType =
  | 'natural_growth'      // 現状延長
  | 'blind_spot'          // 弱点補強
  | 'leverage_point'      // 既存スキルのレバレッジ
  | 'combinatorial_leap'  // 組み合わせ新未来（既存スキルの掛け合わせで唯一の存在になる）
export type EffortLevel = 'low' | 'medium' | 'high'

export interface Recommendation {
  id: string
  type: RecommendationType
  skillName: string
  reasoning: string        // LLMが生成する説明（2〜3文）
  effortLevel: EffortLevel // MBTI親和性に基づく習得コスト
  priority: number         // 1=最高優先
  mbtiRelevance: string    // MBTIとの関連説明（1文）
  actionSteps: string[]    // 具体的なアクション（2〜3個）
  relatedNodeIds: string[] // 関連する既存ノードID
  futureVision?: string    // combinatorial_leap のみ: 「このスキルを加えると〇〇になれる」という将来像（1〜2文）
}

export interface RecommendInput {
  nodes: GraphNode[]
  edges: GraphEdge[]
  mbtiType: string | null  // 例: "INTJ"
}

// ---------------------------------------------------------------------------
// 内部型: アルゴリズムが計算した推薦候補
// ---------------------------------------------------------------------------

interface CandidateSkill {
  nodeId: string
  name: string
  description: string
  tags: string[]
  level: number
  effortLevel: EffortLevel
  relatedGoalIds: string[]
}

// ---------------------------------------------------------------------------
// 努力コスト計算
// ---------------------------------------------------------------------------

function computeEffortLevel(
  node: GraphNode,
  mbtiType: string | null,
): EffortLevel {
  if (!mbtiType) return 'medium'

  const affinity = MBTI_AFFINITY[mbtiType]
  if (!affinity) return 'medium'

  // スキル名・タグ・説明を連結して検索対象テキストを作成
  const searchText = [node.name, ...node.tags, node.description].join(' ')

  const isEasy = affinity.easy.some((kw) => searchText.includes(kw))
  const isHard = affinity.hard.some((kw) => searchText.includes(kw))

  // easy と hard が両方一致した場合は easy 優先（ポジティブ側を優先）
  if (isEasy) return 'low'
  if (isHard) return 'high'
  return 'medium'
}

// ---------------------------------------------------------------------------
// ステップ1: アルゴリズム前処理
// ---------------------------------------------------------------------------

function extractCandidates(
  nodes: GraphNode[],
  edges: GraphEdge[],
  mbtiType: string | null,
): CandidateSkill[] {
  const goalNodes = nodes.filter((n) => n.type === 'goal')

  // contributes_to エッジ: source --contributes_to--> target(goal)
  const contributesEdges = edges.filter((e) => e.type === 'contributes_to')
  // prerequisite エッジ: source --prerequisite--> target
  const prerequisiteEdges = edges.filter((e) => e.type === 'prerequisite')

  const candidateNodeIds = new Set<string>()
  const nodeToGoalIds = new Map<string, Set<string>>()

  const addCandidate = (nodeId: string, goalId: string) => {
    candidateNodeIds.add(nodeId)
    if (!nodeToGoalIds.has(nodeId)) nodeToGoalIds.set(nodeId, new Set())
    nodeToGoalIds.get(nodeId)!.add(goalId)
  }

  // goalへの貢献スキルを収集
  for (const goal of goalNodes) {
    for (const edge of contributesEdges) {
      if (edge.target === goal.id) {
        addCandidate(edge.source, goal.id)
      }
    }
  }

  // candidateの前提スキルも候補に追加（1段階のみ）
  const initialCandidates = new Set(candidateNodeIds)
  for (const candidateId of initialCandidates) {
    for (const edge of prerequisiteEdges) {
      if (edge.target === candidateId) {
        const parentGoals = nodeToGoalIds.get(candidateId) ?? new Set()
        for (const gid of parentGoals) {
          addCandidate(edge.source, gid)
        }
      }
    }
  }

  // goalがなければskillノード全体を候補にする（フォールバック）
  if (goalNodes.length === 0) {
    nodes
      .filter((n) => n.type === 'skill' || n.type === 'learning')
      .forEach((n) => {
        candidateNodeIds.add(n.id)
        // goalなしの場合はgoalIdなし
        if (!nodeToGoalIds.has(n.id)) nodeToGoalIds.set(n.id, new Set())
      })
  }

  const nodeMap = new Map<string, GraphNode>(nodes.map((n) => [n.id, n]))
  const candidates: CandidateSkill[] = []

  for (const id of candidateNodeIds) {
    const node = nodeMap.get(id)
    if (!node) continue
    // goalノード自体は除外
    if (node.type === 'goal') continue
    // 習熟度が最大（5）のスキルは除外
    if (node.level >= 5) continue

    candidates.push({
      nodeId: node.id,
      name: node.name,
      description: node.description,
      tags: node.tags,
      level: node.level,
      effortLevel: computeEffortLevel(node, mbtiType),
      relatedGoalIds: Array.from(nodeToGoalIds.get(id) ?? []),
    })
  }

  // level が低い順（成長余地が大きい順）に並べて最大8件
  candidates.sort((a, b) => a.level - b.level)
  return candidates.slice(0, 8)
}

// ---------------------------------------------------------------------------
// ステップ2: LLMプロンプト構築
// ---------------------------------------------------------------------------

function buildPrompt(
  nodes: GraphNode[],
  mbtiType: string | null,
  candidates: CandidateSkill[],
): string {
  const goalNodes = nodes.filter((n) => n.type === 'goal')
  const skillNodes = nodes.filter((n) => n.type === 'skill' || n.type === 'learning')

  const mbtiConfig = mbtiType ? MBTI_16_TYPES[mbtiType] : null
  const mbtiInfo = mbtiConfig
    ? `${mbtiType}（${mbtiConfig.ja}）: ${mbtiConfig.description}`
    : '未設定'

  const currentSkills =
    skillNodes
      .map((n) => `- ${n.name}（習熟度: ${n.level}/5）`)
      .join('\n') || '（スキルなし）'

  const goals =
    goalNodes
      .map((n) => `- ${n.name}: ${n.description}`)
      .join('\n') || '（目標なし）'

  const candidateList =
    candidates
      .map(
        (c, i) =>
          `${i + 1}. ${c.name}（現在レベル: ${c.level}/5、習得コスト: ${c.effortLevel}）\n   タグ: ${c.tags.join(', ') || 'なし'}\n   説明: ${c.description || 'なし'}\n   ノードID: ${c.nodeId}`,
      )
      .join('\n\n') || '（候補なし）'

  const mbtiSection = mbtiType ? `MBTIタイプ: ${mbtiInfo}` : 'MBTIタイプ: 未設定'
  const mbtiRelevanceHint = mbtiType
    ? 'MBTIタイプとの関連（1文）'
    : 'スキルの汎用的な重要性（1文）'

  return `あなたはキャリア開発AIです。以下の情報からスキル成長レコメンドを4〜5個生成してください。

# ユーザー情報
${mbtiSection}

## 現在のスキル
${currentSkills}

## 目標
${goals}

# 推薦候補（アルゴリズムが選んだもの）
${candidateList}

# 出力形式（JSON配列）
[
  {
    "type": "natural_growth | blind_spot | leverage_point | combinatorial_leap",
    "skillName": "スキル名",
    "reasoning": "なぜこのスキルを推薦するか（2〜3文）",
    "effortLevel": "low | medium | high",
    "priority": 1,
    "mbtiRelevance": "${mbtiRelevanceHint}",
    "actionSteps": ["具体的なアクション1", "アクション2"],
    "relatedNodeIds": ["既存ノードID"],
    "futureVision": "combinatorial_leap の場合のみ: 〇〇 × △△ = □□になれる（1〜2文）"
  }
]

# レコメンドタイプの定義（更新版）
- natural_growth: 現在のスキルの自然な延長。安全で予測可能な成長。
- blind_spot: MBTIの傾向的な弱点だが目標達成に必要なスキル。
- leverage_point: 既存スキルと特性の掛け合わせで高効率に習得・発揮できるスキル。
- combinatorial_leap: 【最重要】このスキルを加えると、既存スキル群の意味が変わり、
  市場でほとんど存在しないユニークな組み合わせが生まれる。
  単なる「次のステップ」ではなく「この人にしかできないこと」を作るスキル。
  必ず1〜2個含めること。

# combinatorial_leap を見つける方法
1. ユーザーの「独自スキル」（isCommon=false）と「一般スキル」の組み合わせを見る
2. 業界横断・領域横断の掛け合わせを探す（例: エンジニア × 特定業界ドメイン知識）
3. 「このスキルを加えると世界に数人しかいない存在になれる」ものを選ぶ
4. futureVision フィールドに「〇〇 × △△ = □□になれる」の形で具体的な将来像を書く

# 出力に含める比率（目安）
- natural_growth: 1〜2個
- blind_spot: 0〜1個
- leverage_point: 1個
- combinatorial_leap: 1〜2個（必須）
合計: 4〜5個

# 注意事項
- 推薦候補の中から選ぶことを基本としてください。適切な候補がない場合は新たなスキルを提案してもよいです
- relatedNodeIds は上記候補のノードIDを使用してください
- combinatorial_leap 以外の type には futureVision を含めないでください
- JSON配列のみ返してください。コードブロック記法（\`\`\`json等）は不要です`
}

// ---------------------------------------------------------------------------
// JSONパース（コードフェンス除去・安全なパース）
// ---------------------------------------------------------------------------

function parseRecommendationsFromText(text: string): unknown[] | null {
  // コードフェンスを除去
  let cleaned = text.trim()
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '')

  // JSON配列部分を抽出（最初の [ から最後の ] まで）
  const start = cleaned.indexOf('[')
  const end = cleaned.lastIndexOf(']')
  if (start === -1 || end === -1 || start >= end) return null

  try {
    const parsed: unknown = JSON.parse(cleaned.slice(start, end + 1))
    if (!Array.isArray(parsed)) return null
    return parsed
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// フォールバック: LLM失敗時にアルゴリズム結果から簡易Recommendationを生成
// ---------------------------------------------------------------------------

function buildFallbackRecommendations(
  candidates: CandidateSkill[],
  mbtiType: string | null,
): Recommendation[] {
  if (candidates.length === 0) return []

  const recs: Recommendation[] = candidates.slice(0, 4).map((c, i) => {
    const type: RecommendationType =
      c.effortLevel === 'low'
        ? 'natural_growth'
        : c.effortLevel === 'high'
          ? 'blind_spot'
          : 'leverage_point'

    const mbtiRelevance = mbtiType
      ? `${mbtiType}タイプとの親和性から、このスキルの習得コストは${c.effortLevel}です。`
      : 'スキルの習得難易度は標準的です。'

    return {
      id: `rec_${Date.now()}_${i}`,
      type,
      skillName: c.name,
      reasoning: `現在の習熟度は${c.level}/5です。目標達成のために重要なスキルとして特定されました。継続的な学習で習熟度を上げることを推奨します。`,
      effortLevel: c.effortLevel,
      priority: i + 1,
      mbtiRelevance,
      actionSteps: [
        `${c.name}に関する基礎資料を収集して学習を開始する`,
        `実際のプロジェクトで${c.name}を活用する機会を作る`,
      ],
      relatedNodeIds: [c.nodeId, ...c.relatedGoalIds],
    } satisfies Recommendation
  })

  // combinatorial_leap フォールバック（既存スキル群の組み合わせ候補）
  if (candidates.length > 0) {
    const leapCandidate = candidates[candidates.length - 1] // 最後の候補をベースにする
    const mbtiRelevance = mbtiType
      ? `${mbtiType}タイプの強みと組み合わせることで、ユニークな専門領域を形成できます。`
      : '既存スキルと組み合わせることで、希少な専門家になれる可能性があります。'

    recs.push({
      id: `rec_${Date.now()}_leap`,
      type: 'combinatorial_leap',
      skillName: leapCandidate.name,
      reasoning: `現在のスキル群に${leapCandidate.name}を加えることで、市場で希少なスキルセットが生まれます。既存スキルの価値が掛け算的に高まり、唯一の存在になれる可能性があります。`,
      effortLevel: leapCandidate.effortLevel,
      priority: recs.length + 1,
      mbtiRelevance,
      actionSteps: [
        `${leapCandidate.name}と既存スキルの組み合わせ事例を調査する`,
        `小規模なプロジェクトで組み合わせを試して独自性を検証する`,
      ],
      relatedNodeIds: [leapCandidate.nodeId, ...leapCandidate.relatedGoalIds],
      futureVision: `既存スキル × ${leapCandidate.name} = 市場でほとんど存在しない専門家になれる可能性があります。`,
    } satisfies Recommendation)
  }

  return recs
}

// ---------------------------------------------------------------------------
// 優先度の正規化（LLMが不正な値を返すケース対応）
// ---------------------------------------------------------------------------

function normalizePriorities(recs: Recommendation[]): Recommendation[] {
  const sorted = [...recs].sort((a, b) => {
    const pa = typeof a.priority === 'number' && isFinite(a.priority) ? a.priority : 999
    const pb = typeof b.priority === 'number' && isFinite(b.priority) ? b.priority : 999
    return pa - pb
  })
  return sorted.map((rec, i) => ({ ...rec, priority: i + 1 }))
}

// ---------------------------------------------------------------------------
// Recommendationの型バリデーション
// ---------------------------------------------------------------------------

function validateRecommendation(raw: unknown): Recommendation | null {
  if (typeof raw !== 'object' || raw === null) return null

  const r = raw as Record<string, unknown>

  const validTypes: RecommendationType[] = ['natural_growth', 'blind_spot', 'leverage_point', 'combinatorial_leap']
  const validEfforts: EffortLevel[] = ['low', 'medium', 'high']

  const type = validTypes.includes(r.type as RecommendationType)
    ? (r.type as RecommendationType)
    : 'natural_growth'

  const effortLevel = validEfforts.includes(r.effortLevel as EffortLevel)
    ? (r.effortLevel as EffortLevel)
    : 'medium'

  const skillName =
    typeof r.skillName === 'string' && r.skillName.trim() ? r.skillName.trim() : null
  if (!skillName) return null

  const actionSteps = Array.isArray(r.actionSteps)
    ? (r.actionSteps as unknown[]).filter((s): s is string => typeof s === 'string')
    : []

  const relatedNodeIds = Array.isArray(r.relatedNodeIds)
    ? (r.relatedNodeIds as unknown[]).filter((s): s is string => typeof s === 'string')
    : []

  const futureVision =
    type === 'combinatorial_leap' && typeof r.futureVision === 'string' && r.futureVision.trim()
      ? r.futureVision.trim()
      : undefined

  return {
    id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    skillName,
    reasoning: typeof r.reasoning === 'string' ? r.reasoning : '',
    effortLevel,
    priority: typeof r.priority === 'number' ? r.priority : 99,
    mbtiRelevance: typeof r.mbtiRelevance === 'string' ? r.mbtiRelevance : '',
    actionSteps,
    relatedNodeIds,
    ...(futureVision !== undefined ? { futureVision } : {}),
  }
}

// ---------------------------------------------------------------------------
// メイン: getRecommendations
// ---------------------------------------------------------------------------

export async function getRecommendations(input: RecommendInput): Promise<Recommendation[]> {
  const { nodes, edges, mbtiType } = input

  // ステップ1: アルゴリズム前処理
  const candidates = extractCandidates(nodes, edges, mbtiType)

  // LLMが無効の場合はフォールバックを即返却
  if (!isLLMEnabled()) {
    return buildFallbackRecommendations(candidates, mbtiType)
  }

  // ステップ2: LLM呼び出し
  const prompt = buildPrompt(nodes, mbtiType, candidates)

  try {
    // レコメンド生成は応答量が多いため60秒タイムアウト
    const rawText = await callLLM(prompt, 60_000)

    if (!rawText || rawText.trim().length === 0) {
      return buildFallbackRecommendations(candidates, mbtiType)
    }

    const parsed = parseRecommendationsFromText(rawText)
    if (!parsed) {
      console.warn('[recommender] JSON parse failed, falling back to algorithm')
      return buildFallbackRecommendations(candidates, mbtiType)
    }

    // バリデーション & フィルタ
    const validated = parsed
      .map(validateRecommendation)
      .filter((r): r is Recommendation => r !== null)

    if (validated.length === 0) {
      console.warn('[recommender] No valid recommendations from LLM, falling back')
      return buildFallbackRecommendations(candidates, mbtiType)
    }

    // 優先度を正規化して返す
    return normalizePriorities(validated)
  } catch (err) {
    console.warn('[recommender] LLM call failed:', err)
    return buildFallbackRecommendations(candidates, mbtiType)
  }
}
