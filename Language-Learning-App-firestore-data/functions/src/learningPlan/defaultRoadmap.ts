export type RoadmapNodeKind = 'lesson' | 'vocab';

export interface RoadmapNode {
  id: string;
  title: string;
  prerequisites: string[];
  children: string[];
  kind: RoadmapNodeKind;
  contentKey: string;
}

export const DEFAULT_ROADMAP_NODES: RoadmapNode[] = [
  {
    id: 'alphabet_pronunciation',
    title: 'Alphabet & Pronunciation',
    prerequisites: [],
    children: ['basic_words'],
    kind: 'lesson',
    contentKey: 'alphabet_pronunciation',
  },
  {
    id: 'basic_words',
    title: 'Basic Words',
    prerequisites: ['alphabet_pronunciation'],
    children: ['phrases_sentences'],
    kind: 'vocab',
    contentKey: 'basic_words',
  },
  {
    id: 'phrases_sentences',
    title: 'Phrases & Sentences',
    prerequisites: ['basic_words'],
    children: [],
    kind: 'lesson',
    contentKey: 'phrases_sentences',
  },
];
