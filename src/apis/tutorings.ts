import { request } from './client';
import type { ApiTutoringListResponse } from './models';

/** 수업 중인 과외의 학생 목록. Swagger의 Item 이름 충돌은 백엔드 실제 DTO로 확인했습니다. */
export const getTutorings = (signal?: AbortSignal) =>
  request<ApiTutoringListResponse>('/api/v1/tutorings?status=ACTIVE', { signal });
