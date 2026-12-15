export type UUID = string;
export type ISODateTime = string;
export type ISODate = string;

export type EisenhowerTag = 'DO_FIRST' | 'SCHEDULE' | 'DELEGATE' | 'ELIMINATE';
export type ReportType = 'DAILY' | 'WEEKLY';

export interface User {
  id: UUID;
  username: string;
  email: string;
  created_at: ISODateTime;
}

export interface UserRegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface UserLoginRequest {
  username: string;
  password: string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: 'bearer' | string;
}

export interface Room {
  id: UUID;
  name: string;
  owner_id: UUID;
  is_active: boolean;
  created_at: ISODateTime;
}

export interface RoomCreateRequest {
  name: string;
}

export interface Task {
  id: UUID;
  user_id: UUID;
  room_id: UUID | null;
  name: string;
  desc: string | null;
  eisenhower_tag: EisenhowerTag;
  is_completed: boolean;
  created_at: ISODateTime;
}

export interface TaskCreateRequest {
  name: string;
  desc?: string | null;
  eisenhower_tag: EisenhowerTag;
  room_id?: UUID | null;
  is_completed?: boolean;
}

export interface TaskUpdateRequest {
  name?: string | null;
  desc?: string | null;
  eisenhower_tag?: EisenhowerTag | null;
  room_id?: UUID | null;
  is_completed?: boolean | null;
}

export interface TimerLog {
  id: UUID;
  user_id: UUID;
  task_id: UUID;
  room_id: UUID | null;
  started_at: ISODateTime;
  ended_at: ISODateTime | null;
  duration_seconds: number;
}

export interface TimerStartRequest {
  task_id: UUID;
  room_id?: UUID | null;
}

export interface ChatLog {
  id: UUID;
  room_id: UUID;
  user_id: UUID;
  message: string;
  created_at: ISODateTime;
}

export interface StudentReport {
  id: UUID;
  user_id: UUID;
  report_type: ReportType;
  period_start: ISODate;
  period_end: ISODate;
  total_focus_seconds: number;
  tasks_completed: number;
  eisenhower_breakdown: Partial<Record<EisenhowerTag, number>>;
  generated_at: ISODateTime;
}

export type WSActionType =
  | 'task.create'
  | 'task.update'
  | 'timer.start'
  | 'timer.stop'
  | 'chat.send';

/**
 * Backend WebSocket envelope (backend/schemas.py: `WSEvent`):
 * `{ "action": "...", "data": { ... } }` for both outbound and broadcast frames.
 */
export interface WSEvent<T = unknown> {
  action: WSActionType | 'error';
  data: T;
  room_id?: UUID;
  user_id?: UUID;
  timestamp?: ISODateTime;
}

export interface WSTaskCreatePayload {
  name: string;
  desc?: string | null;
  eisenhower_tag: EisenhowerTag;
  room_id: UUID;
}

export interface WSTaskUpdatePayload {
  task_id: UUID;
  name?: string | null;
  desc?: string | null;
  eisenhower_tag?: EisenhowerTag | null;
  is_completed?: boolean | null;
}

export interface WSTimerStartPayload {
  task_id: UUID;
  room_id: UUID;
}

export interface WSTimerStopPayload {
  timer_id: UUID;
}

export interface WSChatSendPayload {
  message: string;
}
