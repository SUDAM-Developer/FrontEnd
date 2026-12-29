import { sessionRevision, tokenSubject, updateSession } from './session';
import { API_URL } from '@/config/api';

/** 서버 공통 응답 형식 */
type ApiResponse<T> = {
  isSuccess: boolean;
  code: string;
  message: string;
  result: T;
};

export class ApiError extends Error {
  readonly fieldErrors: Record<string, string>;
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    result?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
    this.fieldErrors = Object.fromEntries(
      result && typeof result === 'object' && !Array.isArray(result)
        ? Object.entries(result).filter(
            (entry): entry is [string, string] =>
              typeof entry[1] === 'string' && entry[1].trim().length > 0,
          )
        : [],
    );
  }
}

export function apiFieldError(error: unknown, key: string): string | undefined {
  return error instanceof ApiError && error.status === 400 && Object.hasOwn(error.fieldErrors, key)
    ? error.fieldErrors[key]
    : undefined;
}

/**
 * 액세스 토큰은 메모리에만 둡니다. 리프레시 토큰은 서버가 HttpOnly 쿠키로 관리하므로
 * 새로고침 뒤에는 `reissueAccessToken`으로 다시 받습니다.
 */
let accessToken: string | null = null;
let loginRequired = false;
const authListeners = new Set<() => void>();
export const requiresLogin = () => loginRequired;
export function subscribeAuthentication(listener: () => void) {
  authListeners.add(listener);
  return () => {
    authListeners.delete(listener);
  };
}
function setLoginRequired(value: boolean) {
  if (value === loginRequired) return;
  loginRequired = value;
  authListeners.forEach((listener) => listener());
}
function expiredSession() {
  return new ApiError(401, 'SESSION_EXPIRED', '로그인이 만료됐어요. 다시 로그인해 주세요.');
}

export function setAccessToken(token: string | null) {
  accessToken = token;
  setLoginRequired(token === null);
  updateSession(token);
}

export function hasAccessToken() {
  return accessToken !== null;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  /** false면 Authorization 헤더를 붙이지 않고, 401이어도 토큰을 재발급하지 않습니다. */
  auth?: boolean;
  idempotencyKey?: string;
  credentials?: 'include' | 'omit';
  /** 기본 30초. 생성 등 긴 처리는 호출부에서 늘립니다. */
  timeoutMs?: number;
};

async function send<T>(path: string, options: RequestOptions): Promise<T> {
  const { method = 'GET', body, auth = true, timeoutMs = 30_000 } = options;
  const headers: Record<string, string> = { Accept: 'application/json' };
  const multipart = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !multipart) headers['Content-Type'] = 'application/json';
  if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (options.signal?.aborted) cancel();
  else options.signal?.addEventListener('abort', cancel, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const interrupted = () => {
    const error = new Error('요청을 취소했어요.');
    error.name = 'AbortError';
    return error;
  };
  try {
    if (controller.signal.aborted) throw interrupted();
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: multipart ? body : JSON.stringify(body),
      signal: controller.signal,
      // 리프레시 토큰 쿠키를 주고받습니다.
      credentials: options.credentials ?? 'include',
    });
    if (controller.signal.aborted) throw interrupted();
    if (response.status === 204 && response.ok) return undefined as T;
    let json: ApiResponse<T> | null = null;
    try {
      json = (await response.json()) as ApiResponse<T>;
    } catch (error) {
      // 응답 본문을 받는 중의 중단도 요청 취소·시간 초과로 구분합니다.
      if (controller.signal.aborted) throw error;
    }
    if (controller.signal.aborted) throw interrupted();
    if (!response.ok || json?.isSuccess !== true) {
      throw new ApiError(
        response.status,
        json?.code ?? `HTTP${response.status}`,
        json?.message ?? '요청을 처리하지 못했어요.',
        json?.result,
      );
    }
    return json.result;
  } catch (error) {
    if (options.signal?.aborted) throw interrupted();
    if (timedOut || error instanceof TypeError) {
      // TypeError를 유지해 기존의 저장 결과 불확실성 판별을 보존합니다.
      throw new TypeError(
        method === 'GET' || path === '/api/v1/auth/reissue'
          ? timedOut
            ? '연결이 지연되고 있어요. 네트워크를 확인한 뒤 다시 시도해 주세요.'
            : '네트워크 연결을 확인해 주세요. 연결 후 다시 시도해 주세요.'
          : '요청 결과를 확인하지 못했어요. 다시 누르기 전에 저장 여부를 확인해 주세요.',
        { cause: error },
      );
    }
    throw error;
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', cancel);
  }
}

let reissuing: Promise<string> | null = null;

/** 리프레시 토큰 쿠키로 액세스 토큰을 다시 받습니다. 동시에 여러 번 불려도 요청은 한 번만 보냅니다. */
export function reissueAccessToken(): Promise<string> {
  const revision = sessionRevision();
  reissuing ??= send<{ accessToken: string }>('/api/v1/auth/reissue', {
    method: 'POST',
    auth: false,
  })
    .then((result) => {
      const token = result?.accessToken;
      if (revision !== sessionRevision())
        throw new ApiError(409, 'SESSION_CHANGED', '로그인 상태가 변경됐어요. 다시 시도해 주세요.');
      if (typeof token !== 'string' || !token.trim())
        throw new ApiError(
          502,
          'INVALID_REISSUE_RESPONSE',
          '로그인 정보를 확인하지 못했어요. 다시 시도해 주세요.',
        );
      setAccessToken(token);
      return token;
    })
    .catch((error: unknown) => {
      if (
        revision === sessionRevision() &&
        error instanceof ApiError &&
        [401, 403].includes(error.status)
      )
        setAccessToken(null);
      throw error;
    })
    .finally(() => {
      reissuing = null;
    });
  return reissuing;
}

/** 인증이 필요한 요청은 401이면 토큰을 한 번 재발급한 뒤 다시 보냅니다. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (options.auth !== false && loginRequired) throw expiredSession();
  const revision = sessionRevision();
  const originalToken = accessToken;
  const assertSession = () => {
    if (options.auth !== false && revision !== sessionRevision())
      throw new ApiError(
        409,
        'SESSION_CHANGED',
        '로그인 계정이 변경됐어요. 화면을 다시 열어 주세요.',
      );
  };
  try {
    const result = await send<T>(path, options);
    assertSession();
    return result;
  } catch (error) {
    if (options.auth === false || !(error instanceof ApiError) || error.status !== 401) throw error;
    if (options.signal?.aborted) throw error;
    assertSession();
    if (loginRequired) throw expiredSession();
    // 다른 요청이 이미 같은 계정의 토큰을 갱신했다면 늦은 401에도 재발급을 반복하지 않습니다.
    const token =
      accessToken && accessToken !== originalToken ? accessToken : await reissueAccessToken();
    if (options.signal?.aborted) throw error;
    if (
      originalToken &&
      (!tokenSubject(originalToken) || tokenSubject(originalToken) !== tokenSubject(token))
    )
      throw new ApiError(
        409,
        'SESSION_CHANGED',
        '로그인 계정이 변경됐어요. 화면을 다시 열어 주세요.',
      );
    const retryRevision = sessionRevision();
    let result: T;
    try {
      result = await send<T>(path, options);
    } catch (retryError) {
      if (
        retryRevision === sessionRevision() &&
        retryError instanceof ApiError &&
        retryError.status === 401
      )
        setAccessToken(null);
      throw retryError;
    }
    if (retryRevision !== sessionRevision())
      throw new ApiError(
        409,
        'SESSION_CHANGED',
        '로그인 계정이 변경됐어요. 화면을 다시 열어 주세요.',
      );
    return result;
  }
}
