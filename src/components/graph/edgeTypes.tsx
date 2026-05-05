import {
  BaseEdge,
  getBezierPath,
  type EdgeProps,
} from '@xyflow/react'
import type { EdgeType, GraphEdge } from '../../types'

const EDGE_CONFIG: Record<EdgeType, { color: string; label: string }> = {
  leverages: { color: '#f59e0b', label: '活用' },
  strengthens: { color: '#6366f1', label: '強化' },
  prerequisite: { color: '#94a3b8', label: '前提' },
  contributes_to: { color: '#8b5cf6', label: '貢献' },
  addresses: { color: '#f43f5e', label: '対処' },
  derives_from: { color: '#10b981', label: '派生' },
}

function weightToStroke(weight: number): number {
  if (weight >= 3) return 4
  if (weight >= 2) return 2.5
  return 1.5
}

type AnimatedEdgeData = {
  edge: GraphEdge
}

export function AnimatedEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps & { data?: AnimatedEdgeData }) {
  const graphEdge = data?.edge
  const edgeType = (graphEdge?.type ?? 'prerequisite') as EdgeType
  const cfg = EDGE_CONFIG[edgeType]
  const strokeWidth = weightToStroke(graphEdge?.weight ?? 1)

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  })

  const animId = `anim-${id}`

  return (
    <>
      {/* Glow/shadow layer */}
      <BaseEdge
        id={`${id}-glow`}
        path={edgePath}
        style={{
          stroke: cfg.color,
          strokeWidth: strokeWidth + 4,
          strokeOpacity: 0.15,
          fill: 'none',
          filter: `blur(3px)`,
        }}
      />

      {/* Main animated edge */}
      <svg style={{ overflow: 'visible', position: 'absolute', top: 0, left: 0 }}>
        <defs>
          <linearGradient id={`grad-${id}`} gradientUnits="userSpaceOnUse"
            x1={sourceX} y1={sourceY} x2={targetX} y2={targetY}>
            <stop offset="0%" stopColor={cfg.color} stopOpacity="0.3" />
            <stop offset="50%" stopColor={cfg.color} stopOpacity="1" />
            <stop offset="100%" stopColor={cfg.color} stopOpacity="0.3" />
          </linearGradient>
        </defs>
        <path
          id={animId}
          d={edgePath}
          stroke={`url(#grad-${id})`}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray="6 4"
          style={{
            animation: `flowEdge 2s linear infinite`,
          }}
        />
      </svg>

      {/* Label */}
      {graphEdge?.label && (
        <foreignObject
          x={labelX - 30}
          y={labelY - 10}
          width={60}
          height={20}
          style={{ overflow: 'visible' }}
        >
          <div
            style={{
              background: 'rgba(13,13,26,0.85)',
              border: `1px solid ${cfg.color}60`,
              borderRadius: '4px',
              color: cfg.color,
              fontSize: '10px',
              fontWeight: 600,
              padding: '1px 5px',
              textAlign: 'center',
              whiteSpace: 'nowrap',
            }}
          >
            {graphEdge.label}
          </div>
        </foreignObject>
      )}

      <style>{`
        @keyframes flowEdge {
          from { stroke-dashoffset: 20; }
          to   { stroke-dashoffset: 0; }
        }
      `}</style>
    </>
  )
}

export const edgeTypes = {
  animatedEdge: AnimatedEdge,
}
