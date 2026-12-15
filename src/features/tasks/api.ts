import { apiRequest } from '../../lib/apiClient';
import type {
  EisenhowerTag,
  Task,
  TaskCreateRequest,
  TaskUpdateRequest,
  UUID,
} from '../../types/domain';

export function getTasks(params?: {
  room_id?: UUID | null;
  eisenhower_tag?: EisenhowerTag;
}): Promise<Task[]> {
  return apiRequest<Task[]>('/tasks', {
    method: 'GET',
    query: {
      room_id: params?.room_id ?? undefined,
      eisenhower_tag: params?.eisenhower_tag,
    },
  });
}

export function createTask(payload: TaskCreateRequest): Promise<Task> {
  return apiRequest<Task>('/tasks', {
    method: 'POST',
    body: payload,
  });
}

export function updateTask(taskId: UUID, payload: TaskUpdateRequest): Promise<Task> {
  return apiRequest<Task>(`/tasks/${encodeURIComponent(taskId)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function deleteTask(taskId: UUID): Promise<void> {
  return apiRequest<void>(`/tasks/${encodeURIComponent(taskId)}`, {
    method: 'DELETE',
  });
}
