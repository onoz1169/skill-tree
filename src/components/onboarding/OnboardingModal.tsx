import { useState } from 'react'
import { useGraphStore } from '../../lib/store/graphStore'
import { generateSkillTree, assignPositions } from '../../lib/llm/generator'
import type { NodeType, EdgeType } from '../../types'

const QA_QUESTIONS = [
  { id: 'role', label: '現在の職種・ポジションは？', placeholder: 'エンジニア、デザイナー、PMなど' },
  { id: 'years', label: 'IT・現職種の経験年数は？', placeholder: '例: IT歴8年、現職5年' },
  { id: 'strengths', label: '自信を持って発揮できるスキル・強みを3つ（カンマ区切り）', placeholder: '例: システム設計, TypeScript, チームビルディング' },
  { id: 'learning', label: '最近学んでいること・深めたいスキルは？', placeholder: '例: Rust, 機械学習, プロダクトマネジメント' },
  { id: 'goal', label: '直近1〜2年の目標は？', placeholder: '例: テックリードになりたい, 自社プロダクトを立ち上げたい' },
  { id: 'challenge', label: '苦手なこと・克服したい課題は？', placeholder: '例: 英語でのプレゼン, 数値分析, タスク管理' },
  { id: 'interest', label: '興味のある分野・技術は？', placeholder: '例: AI/ML, セキュリティ, スタートアップ' },
]

type Mode = 'qa' | 'freetext'

interface Props {
  onComplete: () => void
}

export function OnboardingModal({ onComplete }: Props) {
  const [mode, setMode] = useState<Mode>('qa')
  const [qaAnswers, setQaAnswers] = useState<Record<string, string>>({})
  const [freeText, setFreeText] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const { addNode, addEdge } = useGraphStore()

  const handleGenerate = async () => {
    setStatus('loading')
    setErrorMsg('')

    try {
      let userInput = ''
      if (mode === 'qa') {
        userInput = QA_QUESTIONS.map((q) => `Q: ${q.label}\nA: ${qaAnswers[q.id] ?? '（未回答）'}`).join('\n\n')
      } else {
        userInput = freeText
      }

      const tree = await generateSkillTree(userInput)
      const positions = assignPositions(tree.nodes)

      // ノードを一括追加し、インデックス→IDのマップを作る
      const idMap: string[] = []
      for (let i = 0; i < tree.nodes.length; i++) {
        const n = tree.nodes[i]
        const metadata: Record<string, unknown> = {}
        if (n.mbtiDimension && n.mbtiDimension !== 'null') {
          metadata.traitType = n.mbtiDimension
        }
        if (n.isCommon !== undefined) metadata.isCommon = n.isCommon
        if (n.commonSkillId && n.commonSkillId !== 'null') metadata.commonSkillId = n.commonSkillId
        const node = await addNode({
          type: n.type as NodeType,
          name: n.name,
          description: n.description,
          tags: n.tags ?? [],
          level: n.level ?? 0,
          intensity: n.intensity ?? 3,
          position: positions[i] ?? { x: i * 160 - 400, y: 0 },
          metadata,
        })
        idMap.push(node.id)
      }

      // エッジを一括追加
      for (const e of tree.edges) {
        const sourceId = idMap[e.sourceIndex]
        const targetId = idMap[e.targetIndex]
        if (!sourceId || !targetId) continue
        await addEdge({
          source: sourceId,
          target: targetId,
          type: e.type as EdgeType,
          weight: e.weight ?? 1,
          label: e.label,
        })
      }

      onComplete()
    } catch (err) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : '不明なエラー')
    }
  }

  const qaFilled = QA_QUESTIONS.slice(0, 3).every((q) => qaAnswers[q.id]?.trim())
  const canSubmit = mode === 'freetext' ? freeText.trim().length > 50 : qaFilled

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          background: '#0f1120',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '16px',
          padding: '32px',
          width: '560px',
          maxHeight: '80vh',
          overflowY: 'auto',
          boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
        }}
      >
        <h2 style={{ color: '#f1f5f9', fontSize: '20px', fontWeight: 800, margin: '0 0 6px' }}>
          スキルツリーを生成
        </h2>
        <p style={{ color: '#64748b', fontSize: '13px', margin: '0 0 24px' }}>
          あなたの経験・スキル・目標をAIが自動でグラフ化します
        </p>

        {/* Mode tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
          {(['qa', 'freetext'] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              style={{
                flex: 1,
                padding: '8px',
                borderRadius: '8px',
                border: `1px solid ${mode === m ? '#6366f1' : 'rgba(255,255,255,0.1)'}`,
                background: mode === m ? 'rgba(99,102,241,0.15)' : 'transparent',
                color: mode === m ? '#818cf8' : '#64748b',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {m === 'qa' ? 'Q&A形式' : '経歴を貼り付け'}
            </button>
          ))}
        </div>

        {/* Q&A mode */}
        {mode === 'qa' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {QA_QUESTIONS.map((q) => (
              <div key={q.id}>
                <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', marginBottom: '6px', fontWeight: 600 }}>
                  {q.label}
                  {['role', 'years', 'strengths'].includes(q.id) && (
                    <span style={{ color: '#f43f5e', marginLeft: '4px' }}>*</span>
                  )}
                </label>
                <input
                  type="text"
                  placeholder={q.placeholder}
                  value={qaAnswers[q.id] ?? ''}
                  onChange={(e) => setQaAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    color: '#f1f5f9',
                    fontSize: '13px',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            ))}
          </div>
        )}

        {/* Free text mode */}
        {mode === 'freetext' && (
          <div>
            <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', marginBottom: '6px', fontWeight: 600 }}>
              職務経歴・自己紹介・スキルセットを自由に貼り付けてください
            </label>
            <textarea
              value={freeText}
              onChange={(e) => setFreeText(e.target.value)}
              placeholder={`例:\n10年のWebエンジニア経験。主にTypeScript/React/Node.jsを使ったフルスタック開発。\n直近3年はテックリードとして5名のチームをマネジメント。\nAWS/GCP/Terraformでのインフラ設計も担当。\n今後はプロダクトマネジメントに軸足を移したい。`}
              rows={10}
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                color: '#f1f5f9',
                fontSize: '13px',
                outline: 'none',
                resize: 'vertical',
                boxSizing: 'border-box',
                fontFamily: 'inherit',
                lineHeight: 1.6,
              }}
            />
            <p style={{ color: '#475569', fontSize: '11px', marginTop: '6px' }}>
              {freeText.length} 文字
            </p>
          </div>
        )}

        {/* Error */}
        {status === 'error' && (
          <div style={{ marginTop: '16px', padding: '10px 14px', background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: '8px', color: '#f43f5e', fontSize: '13px' }}>
            {errorMsg}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
          <button
            onClick={onComplete}
            style={{
              flex: '0 0 auto',
              padding: '10px 16px',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.1)',
              background: 'transparent',
              color: '#64748b',
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            スキップ
          </button>
          <button
            onClick={handleGenerate}
            disabled={!canSubmit || status === 'loading'}
            style={{
              flex: 1,
              padding: '10px',
              borderRadius: '8px',
              border: 'none',
              background: canSubmit && status !== 'loading' ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'rgba(255,255,255,0.06)',
              color: canSubmit && status !== 'loading' ? '#fff' : '#475569',
              fontSize: '14px',
              fontWeight: 700,
              cursor: canSubmit && status !== 'loading' ? 'pointer' : 'not-allowed',
              transition: 'all 0.15s',
            }}
          >
            {status === 'loading' ? 'AI生成中...' : 'スキルツリーを生成'}
          </button>
        </div>
      </div>
    </div>
  )
}
