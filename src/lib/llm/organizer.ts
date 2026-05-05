import type { GraphNode } from '../../types'
import type { CommonSkill } from '../../data/commonSkills'
import { callLLM } from './client'

export interface OrganizeResult {
  nodeId: string
  suggestedIsCommon: boolean
  suggestedCommonSkillId: string | null
  confidence: 'high' | 'medium' | 'low'
  reason: string
}

interface LLMClassifyItem {
  nodeId: string
  isCommon: boolean
  commonSkillId: string | null
  confidence: 'high' | 'medium' | 'low'
  reason: string
}

/**
 * Fallback: case-insensitive partial string match against common skill names.
 */
function fuzzyClassify(nodes: GraphNode[], commonSkills: CommonSkill[]): OrganizeResult[] {
  return nodes.map((node) => {
    const nameLower = node.name.toLowerCase()
    const matched = commonSkills.find(
      (cs) =>
        cs.name.toLowerCase() === nameLower ||
        nameLower.includes(cs.name.toLowerCase()) ||
        cs.name.toLowerCase().includes(nameLower),
    )
    if (matched) {
      return {
        nodeId: node.id,
        suggestedIsCommon: true,
        suggestedCommonSkillId: matched.id,
        confidence: 'low' as const,
        reason: `文字列マッチにより "${matched.name}" と一致と判断`,
      }
    }
    return {
      nodeId: node.id,
      suggestedIsCommon: false,
      suggestedCommonSkillId: null,
      confidence: 'low' as const,
      reason: '一般スキルリストに一致するものがなかったため独自スキルと判断',
    }
  })
}

/**
 * LLM-powered skill tree re-classification.
 * Analyzes each skill/learning node and determines whether it matches a
 * common (SFIA-based) skill or is a unique personal skill.
 *
 * IMPORTANT: If there are 0 skill/learning nodes, returns empty array
 * immediately without calling LLM.
 */
export async function organizeSkillTree(
  nodes: GraphNode[],
  commonSkills: CommonSkill[],
): Promise<OrganizeResult[]> {
  const targetNodes = nodes.filter((n) => n.type === 'skill' || n.type === 'learning')

  // No skill/learning nodes — return early without calling LLM
  if (targetNodes.length === 0) {
    return []
  }

  const commonSkillNames = commonSkills.map((cs) => cs.name).join('、')

  const nodeLines = targetNodes.map((n) => `${n.id}: ${n.name}`).join('\n')

  const prompt = `あなたはスキル分類AIです。以下のスキルノードを「一般スキル」か「独自スキル」に分類してください。

# 一般スキルリスト（SFIA準拠）
${commonSkillNames}

# 分類対象ノード
${nodeLines}

以下のJSON配列のみを返してください:
[
  {
    "nodeId": "...",
    "isCommon": true|false,
    "commonSkillId": "一般スキルIDまたはnull",
    "confidence": "high|medium|low",
    "reason": "分類理由（短く）"
  }
]`

  try {
    const raw = await callLLM(prompt, 20_000)

    // Extract JSON array from the response (LLM may wrap in markdown code blocks)
    const jsonMatch = raw.match(/\[[\s\S]*\]/)
    if (!jsonMatch) {
      throw new Error('No JSON array found in LLM response')
    }

    const parsed: LLMClassifyItem[] = JSON.parse(jsonMatch[0])

    return parsed.map((item) => ({
      nodeId: item.nodeId,
      suggestedIsCommon: Boolean(item.isCommon),
      suggestedCommonSkillId: item.commonSkillId ?? null,
      confidence: item.confidence ?? 'low',
      reason: item.reason ?? '',
    }))
  } catch {
    // Fallback to fuzzy string matching if LLM call fails or parse errors
    return fuzzyClassify(targetNodes, commonSkills)
  }
}
