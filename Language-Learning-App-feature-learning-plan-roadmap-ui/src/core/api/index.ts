// API helpers for authenticated backend calls

import { auth } from '../config/firebase';

const FUNCTIONS_BASE_URL = (process.env.EXPO_PUBLIC_FUNCTIONS_URL || '').replace(/\/+$/, '');
const UNAUTHORIZED_MESSAGE = 'You must be signed in to call learning plan endpoints.';

export type LearningPlanRoadmapNode = {
  id: string;
  title: string;
  description?: string;
  prerequisites: string[];
  children: string[];
  position: { x: number; y: number };
  kind: string;
};

export type LearningPlanNodeProgress = {
  mastery: number;
  attempts: number;
  correct: number;
  wrong: number;
};

export type LearningPlanRoadmapResponse = {
  plan?: {
    id?: string;
    [key: string]: unknown;
  };
  roadmap: {
    nodes: LearningPlanRoadmapNode[];
  };
  progressMap: Record<string, LearningPlanNodeProgress | undefined>;
};

export type PostLearningPlanAttemptInput = {
  nodeId: string;
  correct: boolean;
  durationMs?: number;
  planId?: string;
};

export type PostLearningPlanAttemptResponse = {
  nodeId: string;
  planId: string;
  progress: LearningPlanNodeProgress;
};

function ensureBaseUrl(): string {
  if (!FUNCTIONS_BASE_URL) {
    throw new Error('Missing EXPO_PUBLIC_FUNCTIONS_URL configuration.');
  }
  return FUNCTIONS_BASE_URL;
}

async function getAuthToken(): Promise<string> {
  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error(UNAUTHORIZED_MESSAGE);
  }
  return currentUser.getIdToken();
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { error?: string; message?: string };
    return payload.error || payload.message || `Request failed (${response.status}).`;
  } catch {
    return `Request failed (${response.status}).`;
  }
}

async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const token = await getAuthToken();
  const response = await fetch(`${ensureBaseUrl()}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options?.headers || {}),
    },
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as T;
}

export async function getLearningPlanRoadmap(): Promise<LearningPlanRoadmapResponse> {
  return apiRequest<LearningPlanRoadmapResponse>('/learning-plan/roadmap', {
    method: 'GET',
  });
}

export async function postLearningPlanAttempt(
  input: PostLearningPlanAttemptInput
): Promise<PostLearningPlanAttemptResponse> {
  return apiRequest<PostLearningPlanAttemptResponse>('/learning-plan/attempt', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
