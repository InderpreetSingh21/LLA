// Cloud Functions API client (thin wrapper)

import { auth } from '../config/firebase';
import type {
  Question,
  QuestionAttemptInput,
  Quiz,
  QuizAttemptResponse,
  QuizQuestionResponse,
} from '../../types/quiz.types';
import type { ReviewQueueItem, Vocab } from '../../types/vocab.types';
import type { User } from '../../types/user.types';

const FUNCTIONS_BASE_URL = process.env.EXPO_PUBLIC_FUNCTIONS_URL;

type FlashcardDTO = {
  id?: string;
  vocabId?: string;
  frontText?: string;
  backText?: string;
  vocab?: Vocab;
  textNative?: string;
  textTarget?: string;
};

type FlashcardsResponse = {
  flashcards?: FlashcardDTO[];
  vocab?: Vocab[];
};

type ReviewQueueResponse = {
  reviewQueue?: ReviewQueueItemDTO[];
  items?: ReviewQueueItemDTO[];
};

type ReviewQueueItemDTO = {
  vocabId: string;
  dueAt?: string | null;
  priority: number;
  intervalDays?: number;
  ease?: number;
  updatedAt?: string | null;
  vocab?: VocabDTO;
};

type VocabDTO = {
  id: string;
  languageId: string;
  levelId?: string;
  type: Vocab['type'];
  textNative: string;
  textTarget: string;
  audioUrl?: string;
  imageUrl?: string;
  source: Vocab['source'];
  visionResultId?: string;
  createdAt?: string | null;
};

type QuizDTO = {
  id: string;
  title: string;
  type: Quiz['type'];
  createdAt?: string | null;
};

type QuestionDTO = {
  id: string;
  vocabId: string;
  prompt: string;
  correctAnswer: string;
  distractors: string[];
  questionType: Question['questionType'];
  pCorrect?: number;
  pointValue?: number;
};

type QuizzesResponse = {
  quizzes?: QuizDTO[];
};

type QuizQuestionsResponse = {
  quiz: QuizDTO;
  questions: QuestionDTO[];
  adaptiveActive?: boolean;
  scopeAttemptCount?: number;
  modelSource?: 'local' | 'cloudrun';
};

type SubmitQuizAttemptsResponse = QuizAttemptResponse;

export type UpsertProfilePayload = {
  firstName?: string;
  lastName?: string;
  email?: string;
};

export type MyProgressSummary = {
  user: User;
  quizzesTaken: number;
  wordsLearned: number;
  accuracy: number;
  timeSpentMs: number;
};

type UserProfileResponse = {
  user: {
    uid: string;
    email: string;
    firstName: string;
    lastName: string;
    nativeLanguage: string;
    targetLanguage: string;
    profilePictureUrl?: string;
    createdAt?: string | null;
    stats?: {
      totalXp?: number;
      streak?: number;
      lastActive?: string | null;
    };
  };
};

type ProgressSummaryDTO = {
  quizzesTaken?: number;
  wordsLearned?: number;
  accuracy?: number;
  timeSpentMs?: number;
};

type UserProgressSummaryResponse = {
  user: UserProfileResponse['user'];
  summary?: ProgressSummaryDTO;
};

type LearningPlanRoadmapNodeDTO = {
  id: string;
  title: string;
  contentKey?: string;
  mastery?: number;
  locked?: boolean;
};

type LearningPlanRoadmapResponse = {
  nodes?: LearningPlanRoadmapNodeDTO[];
};

type PostLearningPlanAttemptResponseDTO = {
  nodeId: string;
  mastery?: number;
  correct?: boolean;
  nodes?: LearningPlanRoadmapNodeDTO[];
};

export type LearningPlanRoadmapNode = {
  id: string;
  title: string;
  contentKey: string;
  mastery: number;
  locked: boolean;
};

export type AlphabetNodeContent = {
  kind: 'alphabet';
  title: string;
  items: Array<{
    letter: string;
    example: string;
    note: string;
  }>;
  updatedAt?: string | null;
};

export type WordsNodeContent = {
  kind: 'words';
  title: string;
  items: Array<{
    term: string;
    translation: string;
  }>;
  updatedAt?: string | null;
};

export type PhrasesSentencesNodeContent = {
  kind: 'phrases_sentences';
  title: string;
  items: Array<{
    term: string;
    translation: string;
    type?: 'phrase' | 'sentence';
  }>;
  updatedAt?: string | null;
};

export type LearningPlanNodeContent =
  | AlphabetNodeContent
  | WordsNodeContent
  | PhrasesSentencesNodeContent
  | {
      kind?: string;
      title?: string;
      items?: Array<Record<string, unknown>>;
      updatedAt?: string | null;
    };

export type LearningPlanNodeContentResponse = {
  contentKey: string;
  content: LearningPlanNodeContent;
};

export type PostLearningPlanAttemptResponse = {
  nodeId: string;
  mastery: number;
  correct: boolean;
  nodes: LearningPlanRoadmapNode[];
};

function parseDateOrNow(value?: string | null): Date {
  if (!value) {
    return new Date();
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

async function getAuthToken(): Promise<string | null> {
  if (!auth?.currentUser) return null;
  return auth.currentUser.getIdToken();
}

function parseErrorStatus(error: unknown): number | null {
  if (!(error instanceof Error)) return null;
  const match = error.message.match(/^Request failed: (\d{3})/);
  return match ? Number(match[1]) : null;
}

async function requestJson<T>(
  path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
  }
): Promise<T> {
  if (!FUNCTIONS_BASE_URL) {
    throw new Error('Missing EXPO_PUBLIC_FUNCTIONS_URL');
  }

  const token = await getAuthToken();
  const method = options?.method || 'GET';
  const response = await fetch(`${FUNCTIONS_BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(options?.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return (await response.json()) as T;
}

function normalizeFlashcards(payload: FlashcardsResponse): { id: string; front: string; back: string }[] {
  if (payload.flashcards && payload.flashcards.length > 0) {
    return payload.flashcards.map((card, index) => ({
      id: card.id || card.vocabId || `flashcard-${index}`,
      front: card.frontText || card.vocab?.textTarget || card.textTarget || '',
      back: card.backText || card.vocab?.textNative || card.textNative || '',
    }));
  }

  if (payload.vocab && payload.vocab.length > 0) {
    return payload.vocab.map((vocab, index) => ({
      id: vocab.id || `vocab-${index}`,
      front: vocab.textTarget,
      back: vocab.textNative,
    }));
  }

  return [];
}

function normalizeVocab(vocab?: VocabDTO): Vocab | undefined {
  if (!vocab) {
    return undefined;
  }
  return {
    id: vocab.id,
    languageId: vocab.languageId,
    levelId: vocab.levelId,
    type: vocab.type,
    textNative: vocab.textNative,
    textTarget: vocab.textTarget,
    audioUrl: vocab.audioUrl,
    imageUrl: vocab.imageUrl,
    source: vocab.source,
    visionResultId: vocab.visionResultId,
    createdAt: parseDateOrNow(vocab.createdAt),
  };
}

function normalizeReviewQueue(payload: ReviewQueueResponse): ReviewQueueItem[] {
  const items = payload.reviewQueue || payload.items || [];
  return items.map((item) => ({
    vocabId: item.vocabId,
    dueAt: parseDateOrNow(item.dueAt),
    priority: item.priority,
    intervalDays: item.intervalDays,
    ease: item.ease,
    updatedAt: parseDateOrNow(item.updatedAt),
    vocab: normalizeVocab(item.vocab),
  }));
}

function normalizeRoadmapNode(node: LearningPlanRoadmapNodeDTO): LearningPlanRoadmapNode {
  return {
    id: node.id,
    title: node.title,
    contentKey: node.contentKey || node.id,
    mastery: typeof node.mastery === 'number' ? node.mastery : 0,
    locked: !!node.locked,
  };
}

export async function getFlashcards(): Promise<{ id: string; front: string; back: string }[]> {
  const payload = await requestJson<FlashcardsResponse>('/flashcards');
  return normalizeFlashcards(payload);
}

export async function getReviewQueue(): Promise<ReviewQueueItem[]> {
  const payload = await requestJson<ReviewQueueResponse>('/review-queue');
  return normalizeReviewQueue(payload);
}

function normalizeUser(payload: UserProfileResponse): User {
  const rawUser = payload.user;
  return {
    uid: rawUser.uid,
    email: rawUser.email,
    firstName: rawUser.firstName,
    lastName: rawUser.lastName,
    nativeLanguage: rawUser.nativeLanguage || 'en',
    targetLanguage: rawUser.targetLanguage || '',
    profilePictureUrl: rawUser.profilePictureUrl,
    createdAt: parseDateOrNow(rawUser.createdAt),
    stats: {
      totalXp: rawUser.stats?.totalXp ?? 0,
      streak: rawUser.stats?.streak ?? 0,
      lastActive: parseDateOrNow(rawUser.stats?.lastActive),
    },
  };
}

function normalizeQuiz(dto: QuizDTO): Quiz {
  return {
    id: dto.id,
    title: dto.title,
    type: dto.type,
    createdAt: parseDateOrNow(dto.createdAt),
  };
}

function normalizeQuestion(dto: QuestionDTO): Question {
  return {
    id: dto.id,
    vocabId: dto.vocabId,
    prompt: dto.prompt,
    correctAnswer: dto.correctAnswer,
    distractors: dto.distractors,
    questionType: dto.questionType,
    pCorrect: typeof dto.pCorrect === 'number' ? dto.pCorrect : undefined,
    pointValue: typeof dto.pointValue === 'number' ? dto.pointValue : undefined,
  };
}

function normalizeProgressSummary(payload: UserProgressSummaryResponse): MyProgressSummary {
  const summary = payload.summary || {};

  return {
    user: normalizeUser({ user: payload.user }),
    quizzesTaken: typeof summary.quizzesTaken === 'number' ? summary.quizzesTaken : 0,
    wordsLearned: typeof summary.wordsLearned === 'number' ? summary.wordsLearned : 0,
    accuracy: typeof summary.accuracy === 'number' ? summary.accuracy : 0,
    timeSpentMs: typeof summary.timeSpentMs === 'number' ? summary.timeSpentMs : 0,
  };
}

export async function getQuizzes(): Promise<Quiz[]> {
  const payload = await requestJson<QuizzesResponse>('/quizzes');
  return (payload.quizzes || []).map(normalizeQuiz);
}

export async function getQuizQuestions(quizId: string): Promise<QuizQuestionResponse> {
  const payload = await requestJson<QuizQuestionsResponse>(`/quizzes/${quizId}/questions`);
  return {
    quiz: normalizeQuiz(payload.quiz),
    questions: (payload.questions || []).map(normalizeQuestion),
    adaptiveActive: !!payload.adaptiveActive,
    scopeAttemptCount: typeof payload.scopeAttemptCount === 'number' ? payload.scopeAttemptCount : 0,
    modelSource: payload.modelSource === 'cloudrun' ? 'cloudrun' : 'local',
  };
}

export async function submitQuizAttempts(
  quizId: string,
  attempts: QuestionAttemptInput[]
): Promise<SubmitQuizAttemptsResponse> {
  const payload = await requestJson<SubmitQuizAttemptsResponse>(`/quizzes/${quizId}/attempts`, {
    method: 'POST',
    body: { attempts },
  });

  return {
    ...payload,
    modelSource: payload.modelSource === 'cloudrun' ? 'cloudrun' : 'local',
    xpEarned: typeof payload.xpEarned === 'number' ? payload.xpEarned : 0,
    totalXp: typeof payload.totalXp === 'number' ? payload.totalXp : undefined,
  };
}

export async function getMyProfile(): Promise<User | null> {
  try {
    const payload = await requestJson<UserProfileResponse>('/users/me');
    return normalizeUser(payload);
  } catch (error) {
    const status = parseErrorStatus(error);
    if (status === 404) {
      return null;
    }
    throw error;
  }
}

export async function getMyProgressSummary(): Promise<MyProgressSummary> {
  try {
    const payload = await requestJson<UserProgressSummaryResponse>('/users/me/progress-summary');
    return normalizeProgressSummary(payload);
  } catch (error) {
    const status = parseErrorStatus(error);
    if (status !== 404) {
      throw error;
    }

    const fallbackProfile = await getMyProfile();
    if (!fallbackProfile) {
      throw error;
    }

    return {
      user: fallbackProfile,
      quizzesTaken: 0,
      wordsLearned: 0,
      accuracy: 0,
      timeSpentMs: 0,
    };
  }
}

export async function upsertMyProfile(payload: UpsertProfilePayload): Promise<User> {
  const response = await requestJson<UserProfileResponse>('/users/me/profile', {
    method: 'POST',
    body: payload,
  });
  return normalizeUser(response);
}

export async function getLearningPlanRoadmap(): Promise<LearningPlanRoadmapNode[]> {
  const payload = await requestJson<LearningPlanRoadmapResponse>('/learning-plan');
  return (payload.nodes || []).map(normalizeRoadmapNode);
}

export async function getLearningPlanNodeContent(
  contentKey: string
): Promise<LearningPlanNodeContentResponse> {
  return requestJson<LearningPlanNodeContentResponse>(
    `/learning-plan/node-content/${encodeURIComponent(contentKey)}`
  );
}

export async function postLearningPlanAttempt(
  nodeId: string,
  options?: {
    correct?: boolean;
    masteryDelta?: number;
  }
): Promise<PostLearningPlanAttemptResponse> {
  const payload = await requestJson<PostLearningPlanAttemptResponseDTO>('/learning-plan/attempt', {
    method: 'POST',
    body: {
      nodeId,
      ...(options?.correct !== undefined ? { correct: options.correct } : {}),
      ...(typeof options?.masteryDelta === 'number'
        ? { masteryDelta: options.masteryDelta }
        : {}),
    },
  });

  return {
    nodeId: payload.nodeId,
    mastery: typeof payload.mastery === 'number' ? payload.mastery : 0,
    correct: payload.correct !== false,
    nodes: (payload.nodes || []).map(normalizeRoadmapNode),
  };
}
