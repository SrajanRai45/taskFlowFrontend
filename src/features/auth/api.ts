import { apiRequest } from '../../lib/apiClient';
import type {
  AuthTokenResponse,
  User,
  UserLoginRequest,
  UserRegisterRequest,
} from '../../types/domain';

export function postRegister(payload: UserRegisterRequest): Promise<User> {
  return apiRequest<User>('/auth/register', {
    method: 'POST',
    body: payload,
    skipAuth: true,
  });
}

export function postLogin(payload: UserLoginRequest): Promise<AuthTokenResponse> {
  return apiRequest<AuthTokenResponse>('/auth/login', {
    method: 'POST',
    body: payload,
    skipAuth: true,
  });
}
