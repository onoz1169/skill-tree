import type { GraphNode, GraphEdge, Suggestion, NodeMetadata } from '../../types'
import { computeUserPrimaryType, affinityCost } from '../traitTypes'

export function computeSuggestions(
  nodes: GraphNode[],
  edges: GraphEdge[],
  maxResults = 5,
): Suggestion[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]))
  const suggestions: Suggestion[] = []
  const seen = new Set<string>()

  // ユーザーの主要タイプを trait ノードから算出
  const traitNodes = nodes.filter((n) => n.type === 'trait')
  const userPrimaryType = computeUserPrimaryType(traitNodes)

  /**
   * スキル/学習ノードの習得コスト倍率を取得する。
   * - ユーザーの主要タイプが不明な場合は 1.0 (調整なし)
   * - ノードに traitType が設定されていない場合は 1.0
   */
  function getAffinityCostForNode(node: GraphNode): number {
    if (!userPrimaryType) return 1.0
    const meta = node.metadata as NodeMetadata
    const skillType = meta.traitType
    if (!skillType) return 1.0
    return affinityCost(userPrimaryType, skillType)
  }

  // 1. 強み活用型 (strength_leverage)
  const strongTraits = nodes.filter((n) => n.type === 'trait' && n.intensity >= 3)
  for (const trait of strongTraits) {
    // BFS 深さ2で leverages / strengthens エッジを辿る
    type QueueItem = { nodeId: string; depth: number; accumulatedScore: number }
    const queue: QueueItem[] = [{ nodeId: trait.id, depth: 0, accumulatedScore: 0 }]
    const visited = new Set<string>([trait.id])

    while (queue.length > 0) {
      const { nodeId, depth, accumulatedScore } = queue.shift()!
      if (depth >= 2) continue

      const outEdges = edges.filter(
        (e) =>
          e.source === nodeId &&
          (e.type === 'leverages' || e.type === 'strengthens'),
      )

      for (const edge of outEdges) {
        if (visited.has(edge.target)) continue
        visited.add(edge.target)

        const targetNode = nodeMap.get(edge.target)
        if (!targetNode) continue

        const stepScore =
          depth === 0
            ? trait.intensity * edge.weight
            : accumulatedScore + edge.weight

        if (
          (targetNode.type === 'skill' || targetNode.type === 'learning') &&
          targetNode.level < 3
        ) {
          const baseScore = stepScore / (targetNode.level + 1)
          // 相性コストで割る（コストが高いほど提案優先度が下がる）
          const costMultiplier = getAffinityCostForNode(targetNode)
          const score = baseScore / costMultiplier

          suggestions.push({
            nodeId: targetNode.id,
            score,
            category: 'strength_leverage',
            reason: `特性「${trait.name}」（強度${trait.intensity}）を活用できるノード`,
          })
        }

        queue.push({ nodeId: edge.target, depth: depth + 1, accumulatedScore: stepScore })
      }
    }
  }

  // 2. 課題解決型 (challenge_solve) — 相性コスト調整は適用しない
  const challengeNodes = nodes.filter((n) => n.type === 'challenge')
  for (const challenge of challengeNodes) {
    const addressEdges = edges.filter(
      (e) => e.target === challenge.id && e.type === 'addresses',
    )
    for (const edge of addressEdges) {
      const skillNode = nodeMap.get(edge.source)
      if (!skillNode) continue
      if (
        (skillNode.type === 'skill' || skillNode.type === 'learning') &&
        skillNode.level < 3
      ) {
        suggestions.push({
          nodeId: skillNode.id,
          score: edge.weight * 2,
          category: 'challenge_solve',
          reason: `課題「${challenge.name}」への対処に直結するノード`,
        })
      }
    }
  }

  // 3. 目標最短型 (goal_path)
  const goalNodes = nodes.filter((n) => n.type === 'goal')
  for (const goal of goalNodes) {
    const contributesEdges = edges.filter(
      (e) => e.target === goal.id && e.type === 'contributes_to',
    )
    for (const edge of contributesEdges) {
      const skillNode = nodeMap.get(edge.source)
      if (!skillNode) continue
      if (
        (skillNode.type === 'skill' || skillNode.type === 'learning') &&
        skillNode.level < 3
      ) {
        const baseScore = edge.weight
        // 相性コストで割る
        const costMultiplier = getAffinityCostForNode(skillNode)
        const score = baseScore / costMultiplier

        suggestions.push({
          nodeId: skillNode.id,
          score,
          category: 'goal_path',
          reason: `目標「${goal.name}」への最短経路上のノード`,
        })
      }
    }
  }

  // スコア降順ソート、重複排除、maxResults件返す
  suggestions.sort((a, b) => b.score - a.score)

  const deduped: Suggestion[] = []
  for (const s of suggestions) {
    if (!seen.has(s.nodeId)) {
      seen.add(s.nodeId)
      deduped.push(s)
    }
    if (deduped.length >= maxResults) break
  }

  return deduped
}
