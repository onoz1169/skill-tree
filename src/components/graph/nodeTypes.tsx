import { Handle, Position, type NodeProps } from '@xyflow/react'
import { motion } from 'framer-motion'
import type { GraphNode, NodeType } from '../../types'
import { useGraphStore } from '../../lib/store/graphStore'
import { getNodeDisplayColor } from '../../lib/colorUtils'
import { TRAIT_TYPES, TRAIT_TYPE_IDS, type TraitTypeId } from '../../lib/traitTypes'

// ノードタイプ別デザイン設定
const NODE_CONFIG: Record<NodeType, {
  color: string
  ring: string
  bg: string
  glow: string
  icon: string
  label: string
  borderRadius: string
  gradient: string
}> = {
  goal: {
    color: '#a78bfa',
    ring: '#8b5cf6',
    bg: 'rgba(139,92,246,0.1)',
    glow: 'rgba(139,92,246,0.35)',
    icon: '◎',
    label: '目標',
    borderRadius: '16px',
    gradient: 'linear-gradient(135deg, rgba(139,92,246,0.18) 0%, rgba(99,102,241,0.06) 100%)',
  },
  trait: {
    color: '#fbbf24',
    ring: '#f59e0b',
    bg: 'rgba(245,158,11,0.08)',
    glow: 'rgba(245,158,11,0.3)',
    icon: '◇',
    label: '特性',
    borderRadius: '20px',
    gradient: 'linear-gradient(135deg, rgba(245,158,11,0.14) 0%, rgba(251,191,36,0.04) 100%)',
  },
  skill: {
    color: '#818cf8',
    ring: '#6366f1',
    bg: 'rgba(99,102,241,0.08)',
    glow: 'rgba(99,102,241,0.25)',
    icon: '▣',
    label: 'スキル',
    borderRadius: '10px',
    gradient: 'linear-gradient(135deg, rgba(99,102,241,0.12) 0%, rgba(99,102,241,0.03) 100%)',
  },
  learning: {
    color: '#34d399',
    ring: '#10b981',
    bg: 'rgba(16,185,129,0.07)',
    glow: 'rgba(16,185,129,0.2)',
    icon: '◈',
    label: '学習',
    borderRadius: '10px',
    gradient: 'linear-gradient(135deg, rgba(16,185,129,0.12) 0%, rgba(16,185,129,0.03) 100%)',
  },
  challenge: {
    color: '#fb7185',
    ring: '#f43f5e',
    bg: 'rgba(244,63,94,0.07)',
    glow: 'rgba(244,63,94,0.2)',
    icon: '△',
    label: '課題',
    borderRadius: '10px',
    gradient: 'linear-gradient(135deg, rgba(244,63,94,0.12) 0%, rgba(244,63,94,0.03) 100%)',
  },
}

function LevelDots({ level, color }: { level: number; color: string }) {
  return (
    <div style={{ display: 'flex', gap: '3px', marginTop: '5px' }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          style={{
            display: 'inline-block',
            width: '5px',
            height: '5px',
            borderRadius: '50%',
            backgroundColor: i <= level ? color : 'rgba(255,255,255,0.12)',
            boxShadow: i <= level ? `0 0 4px ${color}80` : 'none',
            transition: 'all 0.2s',
          }}
        />
      ))}
    </div>
  )
}

function TraitChip({ traitType }: { traitType: TraitTypeId }) {
  const cfg = TRAIT_TYPES[traitType]
  return (
    <div
      title={cfg.ja}
      style={{
        position: 'absolute',
        top: '7px',
        right: '7px',
        width: '7px',
        height: '7px',
        borderRadius: '50%',
        background: cfg.color,
        boxShadow: `0 0 5px ${cfg.color}`,
      }}
    />
  )
}

function UniqueBadge() {
  return (
    <div style={{
      position: 'absolute',
      top: '-1px',
      left: '12px',
      fontSize: '7.5px',
      fontWeight: 700,
      color: '#fbbf24',
      background: 'rgba(251,191,36,0.14)',
      border: '1px solid rgba(251,191,36,0.3)',
      borderRadius: '0 0 5px 5px',
      padding: '1px 6px',
      letterSpacing: '0.06em',
    }}>
      ✦ 独自
    </div>
  )
}

function CommonBadge() {
  return (
    <div style={{
      position: 'absolute',
      top: '-1px',
      left: '12px',
      fontSize: '7.5px',
      fontWeight: 600,
      color: '#475569',
      background: 'rgba(71,85,105,0.15)',
      border: '1px solid rgba(71,85,105,0.2)',
      borderRadius: '0 0 5px 5px',
      padding: '1px 6px',
      letterSpacing: '0.04em',
    }}>
      ◆ 一般
    </div>
  )
}

type SkillTreeNodeData = { node: GraphNode }

export function SkillTreeNode({ data, selected }: NodeProps & { data: SkillTreeNodeData }) {
  const graphNode = data.node
  const cfg = NODE_CONFIG[graphNode.type]
  const getUserPrimaryType = useGraphStore((s) => s.getUserPrimaryType)

  const userPrimaryType = getUserPrimaryType()
  const nodeTraitType = graphNode.metadata.traitType as TraitTypeId | undefined
  const isCommon = graphNode.metadata.isCommon as boolean | undefined
  const isUniqueSkill = (graphNode.type === 'skill' || graphNode.type === 'learning') && isCommon === false

  const affinityDisplay = getNodeDisplayColor(nodeTraitType, userPrimaryType)
  const hasAffinity = !!userPrimaryType && !!nodeTraitType

  const mainColor = hasAffinity ? affinityDisplay.color : cfg.color
  const ringColor = hasAffinity ? affinityDisplay.color : cfg.ring

  // 独自スキル専用のゴールドグロー
  const borderColor = selected
    ? (isUniqueSkill ? 'rgba(251,191,36,0.7)' : ringColor)
    : (isUniqueSkill ? 'rgba(251,191,36,0.4)' : `${mainColor}50`)

  const background = isUniqueSkill
    ? 'linear-gradient(135deg, rgba(251,191,36,0.1) 0%, rgba(245,158,11,0.04) 100%)'
    : hasAffinity
      ? `${affinityDisplay.color}12`
      : cfg.gradient

  const boxShadow = selected
    ? (isUniqueSkill
        ? `0 0 0 2px rgba(251,191,36,0.4), 0 0 20px rgba(251,191,36,0.5), 0 8px 24px rgba(0,0,0,0.5)`
        : `0 0 0 2px ${ringColor}60, 0 0 24px ${cfg.glow}, 0 8px 24px rgba(0,0,0,0.5)`)
    : (isUniqueSkill
        ? `0 0 12px rgba(251,191,36,0.25), 0 4px 12px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.06)`
        : `0 0 0 1px rgba(255,255,255,0.04), 0 4px 12px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.06)`)

  const hoverShadow = isUniqueSkill
    ? `0 0 20px rgba(251,191,36,0.4), 0 8px 20px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)`
    : `0 0 16px ${cfg.glow}, 0 8px 20px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)`

  const truncatedName = graphNode.name.length > 16 ? graphNode.name.slice(0, 15) + '…' : graphNode.name

  // goalノードは幅広
  const minWidth = graphNode.type === 'goal' ? '170px' : '140px'

  return (
    <motion.div
      initial={{ scale: 0.75, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 280, damping: 22 }}
      style={{
        minWidth,
        padding: graphNode.type === 'goal' ? '12px 16px' : '10px 14px',
        paddingTop: (graphNode.type === 'skill' || graphNode.type === 'learning') && isCommon !== undefined ? '18px' : undefined,
        borderRadius: cfg.borderRadius,
        background,
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        border: `1.5px solid ${borderColor}`,
        boxShadow,
        color: '#e2e8f0',
        cursor: 'pointer',
        transition: 'box-shadow 0.2s ease, border-color 0.2s ease',
        position: 'relative',
      }}
      whileHover={{ boxShadow: hoverShadow, scale: 1.02 }}
    >
      {/* MBTI次元チップ（trait ノード） */}
      {nodeTraitType && TRAIT_TYPE_IDS.includes(nodeTraitType) && (
        <TraitChip traitType={nodeTraitType} />
      )}

      {/* 一般/独自バッジ */}
      {(graphNode.type === 'skill' || graphNode.type === 'learning') && isCommon !== undefined && (
        isUniqueSkill ? <UniqueBadge /> : <CommonBadge />
      )}

      {/* タイプバッジ */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
        <span style={{
          fontSize: '11px',
          lineHeight: 1,
          color: isUniqueSkill ? '#fbbf24' : mainColor,
          opacity: 0.85,
        }}>
          {cfg.icon}
        </span>
        <span style={{
          fontSize: '8.5px',
          fontWeight: 700,
          letterSpacing: '0.09em',
          textTransform: 'uppercase',
          color: isUniqueSkill ? '#fbbf24' : mainColor,
          opacity: 0.8,
        }}>
          {cfg.label}
        </span>
      </div>

      {/* ノード名 */}
      <div style={{
        fontSize: graphNode.type === 'goal' ? '14px' : '13px',
        fontWeight: graphNode.type === 'goal' ? 700 : 600,
        color: '#f1f5f9',
        lineHeight: 1.3,
        letterSpacing: graphNode.type === 'goal' ? '-0.01em' : '0',
      }}>
        {truncatedName}
      </div>

      {/* レベルドット */}
      <LevelDots level={graphNode.level} color={isUniqueSkill ? '#fbbf24' : mainColor} />

      {/* ハンドル */}
      <Handle type="target" position={Position.Top}
        style={{ background: mainColor, border: `2px solid ${ringColor}`, width: 7, height: 7, opacity: 0.7 }}
      />
      <Handle type="source" position={Position.Bottom}
        style={{ background: mainColor, border: `2px solid ${ringColor}`, width: 7, height: 7, opacity: 0.7 }}
      />
      <Handle type="target" position={Position.Left} id="left-target"
        style={{ background: mainColor, border: `2px solid ${ringColor}`, width: 7, height: 7, opacity: 0.7 }}
      />
      <Handle type="source" position={Position.Right} id="right-source"
        style={{ background: mainColor, border: `2px solid ${ringColor}`, width: 7, height: 7, opacity: 0.7 }}
      />
    </motion.div>
  )
}

export const nodeTypes = { skillTreeNode: SkillTreeNode }
