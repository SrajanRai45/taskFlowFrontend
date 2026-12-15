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

export interface AuthTokenResponse {
  access_token: string;
  token_type: 'bearer';
}

export interface Room {
  id: UUID;
  name: string;
  owner_id: UUID;
  is_active: boolean;
  created_at: ISODateTime;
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

export interface TimerLog {
  id: UUID;
  user_id: UUID;
  task_id: UUID;
  room_id: UUID | null;
  started_at: ISODateTime;
  ended_at: ISODateTime | null;
  duration_seconds: number;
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

export interface WSEvent<T = unknown> {
  action: WSActionType;
  payload: T;
  room_id?: UUID;
  user_id?: UUID;
  timestamp?: ISODateTime;
}
