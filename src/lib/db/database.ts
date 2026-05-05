import Dexie, { type EntityTable } from 'dexie'
import { v4 as uuidv4 } from 'uuid'
import type { GraphNode, GraphEdge, LevelEvent } from '../../types'

type LevelEventRow = LevelEvent & { id: string }

class SkillTreeDB extends Dexie {
  nodes!: EntityTable<GraphNode, 'id'>
  edges!: EntityTable<GraphEdge, 'id'>
  levelEvents!: EntityTable<LevelEventRow, 'id'>

  constructor() {
    super('skill-tree-db')
    this.version(1).stores({
      nodes: 'id, type, name, *tags, createdAt',
      edges: 'id, source, target, type',
      levelEvents: 'id, nodeId, createdAt',
    })
  }
}

export const db = new SkillTreeDB()

export async function getAllNodes(): Promise<GraphNode[]> {
  return db.nodes.toArray()
}

export async function getNode(id: string): Promise<GraphNode | undefined> {
  return db.nodes.get(id)
}

export async function upsertNode(node: GraphNode): Promise<void> {
  await db.nodes.put(node)
}

export async function deleteNode(id: string): Promise<void> {
  await db.transaction('rw', db.nodes, db.edges, async () => {
    await db.nodes.delete(id)
    const relatedEdges = await db.edges
      .where('source')
      .equals(id)
      .or('target')
      .equals(id)
      .primaryKeys()
    await db.edges.bulkDelete(relatedEdges as string[])
  })
}

export async function getAllEdges(): Promise<GraphEdge[]> {
  return db.edges.toArray()
}

export async function upsertEdge(edge: GraphEdge): Promise<void> {
  await db.edges.put(edge)
}

export async function deleteEdge(id: string): Promise<void> {
  await db.edges.delete(id)
}

export async function addLevelEvent(event: Omit<LevelEvent, 'id'>): Promise<void> {
  const row: LevelEventRow = { ...event, id: uuidv4() }
  await db.levelEvents.add(row)
}

export async function getLevelEvents(nodeId: string): Promise<LevelEventRow[]> {
  return db.levelEvents.where('nodeId').equals(nodeId).sortBy('createdAt')
}

export async function exportData(): Promise<{
  nodes: GraphNode[]
  edges: GraphEdge[]
  events: LevelEventRow[]
}> {
  const [nodes, edges, events] = await Promise.all([
    db.nodes.toArray(),
    db.edges.toArray(),
    db.levelEvents.toArray(),
  ])
  return { nodes, edges, events }
}

export async function importData(data: {
  nodes: GraphNode[]
  edges: GraphEdge[]
  events: LevelEventRow[]
}): Promise<void> {
  await db.transaction('rw', db.nodes, db.edges, db.levelEvents, async () => {
    await db.nodes.clear()
    await db.edges.clear()
    await db.levelEvents.clear()
    await db.nodes.bulkAdd(data.nodes)
    await db.edges.bulkAdd(data.edges)
    await db.levelEvents.bulkAdd(data.events)
  })
}
