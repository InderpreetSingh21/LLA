import { useQuery } from '@tanstack/react-query';

import { getLearningPlanRoadmap, getMyProgressSummary } from '../api';
import { useAuth } from '../providers';
import { queryKeys } from '../providers';

export function useProgressSummary() {
  const { user } = useAuth();
  const uid = user?.uid;

  return useQuery({
    queryKey: uid ? queryKeys.progressSummary(uid) : ['user', 'anonymous', 'progressSummary'],
    queryFn: getMyProgressSummary,
    enabled: !!uid,
    staleTime: 1000 * 30,
  });
}

export function useLearningPlanRoadmapData() {
  const { user } = useAuth();
  const uid = user?.uid;

  return useQuery({
    queryKey: uid ? queryKeys.roadmap(uid) : ['roadmap', 'anonymous'],
    queryFn: getLearningPlanRoadmap,
    enabled: !!uid,
    staleTime: 1000 * 30,
  });
}
