export type RoadmapNode = {
  id: string
  title: string
  description?: string
  prerequisites: string[]
  children: string[]
  position: { x: number; y: number }
  kind: "lesson" | "vocab" | "review" | "checkpoint"
}

export const defaultRoadmap: { nodes: RoadmapNode[] } = {
  nodes: [
    {
      id: "alphabet_pronunciation",
      title: "Alphabet & Pronunciation",
      description:
        "Learn letter sounds, how syllables are formed, and core pronunciation basics.",
      prerequisites: [],
      children: [],
      position: { x: 80, y: 80 },
      kind: "lesson",
    },
  ],
}

export function isValidNodeId(nodeId: string): boolean {
  return defaultRoadmap.nodes.some((node) => node.id === nodeId)
}
