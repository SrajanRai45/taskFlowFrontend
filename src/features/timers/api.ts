import { apiRequest } from '../../lib/apiClient';
import type { TimerLog, TimerStartRequest, UUID } from '../../types/domain';

export function startTimer(payload: TimerStartRequest): Promise<TimerLog> {
  return apiRequest<TimerLog>('/timers/start', {
    method: 'POST',
    body: payload,
  });
}

export function stopTimer(timerId: UUID): Promise<TimerLog> {
  return apiRequest<TimerLog>(`/timers/${encodeURIComponent(timerId)}/stop`, {
    method: 'POST',
  });
}

export function getTimerLogs(params?: {
  room_id?: UUID;
  task_id?: UUID;
}): Promise<TimerLog[]> {
  return apiRequest<TimerLog[]>('/timers/logs', {
    method: 'GET',
    query: params,
  });
}
