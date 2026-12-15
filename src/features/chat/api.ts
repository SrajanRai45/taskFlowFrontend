import { apiRequest } from '../../lib/apiClient';
import type { ChatLog, UUID } from '../../types/domain';

export function getRoomChatHistory(roomId: UUID, limit: number = 50): Promise<ChatLog[]> {
  return apiRequest<ChatLog[]>(`/rooms/${encodeURIComponent(roomId)}/chat`, {
    method: 'GET',
    query: { limit },
  });
}
