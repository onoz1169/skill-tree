import type { GraphNode } from '../../types'
import type { NodeMetadata } from '../../types'
import { callLLM } from './client'

export type ShareFormat = 'linkedin' | 'twitter' | 'bio' | 'resume_bullet'

export interface ShareResult {
  format: ShareFormat
  text: string
  charCount: number
}

function buildSkillSummary(nodes: GraphNode[]): {
  commonSkills: GraphNode[]
  uniqueSkills: GraphNode[]
  goals: GraphNode[]
} {
  const skillNodes = nodes.filter((n) => n.type === 'skill')

  const commonSkills = skillNodes
    .filter((n) => (n.metadata as NodeMetadata).isCommon === true)
    .sort((a, b) => b.level - a.level)

  const uniqueSkills = skillNodes
    .filter((n) => (n.metadata as NodeMetadata).isCommon === false)
    .sort((a, b) => b.level - a.level)

  const goals = nodes.filter((n) => n.type === 'goal')

  return { commonSkills, uniqueSkills, goals }
}

function buildContextBlock(
  commonSkills: GraphNode[],
  uniqueSkills: GraphNode[],
  goals: GraphNode[],
  mbtiType: string | null,
): string {
  const lines: string[] = []

  if (mbtiType) {
    lines.push(`MBTIタイプ: ${mbtiType}`)
  }

  if (goals.length > 0) {
    lines.push('\n【目標】')
    goals.forEach((g) => lines.push(`- ${g.name}: ${g.description}`))
  }

  if (commonSkills.length > 0) {
    lines.push('\n【一般スキル（習熟度高い順）】')
    commonSkills.forEach((s) =>
      lines.push(`- ${s.name}（習熟度: ${s.level}/5）`)
    )
  }

  if (uniqueSkills.length > 0) {
    lines.push('\n【独自スキル】')
    uniqueSkills.forEach((s) =>
      lines.push(`- ${s.name}（習熟度: ${s.level}/5）: ${s.description}`)
    )
  }

  return lines.join('\n')
}

function buildPrompt(
  format: ShareFormat,
  contextBlock: string,
): string {
  const formatInstructions: Record<ShareFormat, string> = {
    linkedin: `LinkedInプロフィールの「概要」欄向けの自己紹介文を生成してください。
条件:
- 日本語、300〜500字
- スキルの強み・これまでの経験・目指す方向性を含める
- 採用担当者や同業者が読む想定で、具体的かつ誠実なトーンで
- 箇条書きではなく文章（段落形式）
- 余計な説明・注釈は一切不要。生成テキストのみ出力すること`,

    twitter: `X（Twitter）への投稿文を生成してください。
条件:
- 日本語、140字以内（厳守）
- 学びや成長の発信として自然なトーン
- ハッシュタグを2〜3個付ける（文字数に含む）
- 余計な説明・注釈は一切不要。生成テキストのみ出力すること`,

    bio: `ポートフォリオサイト向けのプロフィール文を生成してください。
条件:
- 日本語、150〜250字
- 簡潔かつ印象的。読んだ人に「この人に頼みたい」と思わせる
- 技術と人柄の両面を伝える
- 余計な説明・注釈は一切不要。生成テキストのみ出力すること`,

    resume_bullet: `職務経歴書向けのスキル箇条書きを生成してください。
条件:
- 5〜8項目
- 各項目は「・スキル名: 説明（経験年数や実績）」の形式
  例: 「・TypeScript: 実務5年、大規模SPA開発」
- 習熟度レベルを反映した表現にすること（レベル5＝専門家、レベル3＝実務経験あり等）
- 余計な説明・注釈は一切不要。箇条書きのみ出力すること`,
  }

  return `以下のスキルツリーデータをもとに、${formatInstructions[format]}

---
${contextBlock}
---`
}

export async function generateShareText(
  nodes: GraphNode[],
  mbtiType: string | null,
  format: ShareFormat,
): Promise<ShareResult> {
  const { commonSkills, uniqueSkills, goals } = buildSkillSummary(nodes)
  const contextBlock = buildContextBlock(commonSkills, uniqueSkills, goals, mbtiType)
  const prompt = buildPrompt(format, contextBlock)

  const text = await callLLM(prompt, 30_000)
  const trimmed = text.trim()

  return {
    format,
    text: trimmed,
    charCount: trimmed.length,
  }
}
