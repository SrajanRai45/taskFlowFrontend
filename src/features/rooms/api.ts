import { apiRequest } from '../../lib/apiClient';
import type { Room, RoomCreateRequest } from '../../types/domain';

export function createRoom(payload: RoomCreateRequest): Promise<Room> {
  return apiRequest<Room>('/rooms', {
    method: 'POST',
    body: payload,
  });
}
