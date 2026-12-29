import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const url = (source) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
async function client() {
  const session = url(
    (await readFile(new URL('../src/apis/session.ts', import.meta.url), 'utf8')) +
      `\n// ${Math.random()}`,
  );
  let source = await readFile(new URL('../src/apis/client.ts', import.meta.url), 'utf8');
  source = source
    .replace("'./session'", JSON.stringify(session))
    .replace("import { API_URL } from '@/config/api';", "const API_URL = 'https://example.test';");
  return import(url(source));
}
const token = (sub, n = 1) =>
  `header.${Buffer.from(JSON.stringify({ sub, n })).toString('base64url')}.signature`;
const response = (result, status = 200) =>
  new Response(JSON.stringify({ isSuccess: status === 200, result }), { status });
test('같은 계정 토큰 갱신은 원래 요청을 재시도한다', async () => {
  const api = await client();
  api.setAccessToken(token('teacher-a'));
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (path, options) => {
    calls.push({ path, options });
    return path.endsWith('/reissue')
      ? response({ accessToken: token('teacher-a', 2) })
      : calls.length === 1
        ? response(null, 401)
        : response({ saved: true });
  };
  try {
    assert.deepEqual(await api.request('/records', { method: 'POST' }), { saved: true });
    assert.equal(calls.length, 3);
  } finally {
    globalThis.fetch = original;
  }
});
test('재발급된 토큰이 다른 계정이면 학생·계좌 요청을 다시 보내지 않는다', async () => {
  const api = await client();
  api.setAccessToken(token('teacher-a'));
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (path) => {
    calls.push(path);
    return path.endsWith('/reissue')
      ? response({ accessToken: token('teacher-b') })
      : response(null, 401);
  };
  try {
    await assert.rejects(api.request('/records', { method: 'POST' }), /계정이 변경/);
    assert.equal(calls.length, 2);
  } finally {
    globalThis.fetch = original;
  }
});
test('조회 도중 계정이 바뀌면 늦은 계좌 응답을 버린다', async () => {
  const api = await client();
  api.setAccessToken(token('teacher-a'));
  const original = globalThis.fetch;
  let finish;
  globalThis.fetch = () =>
    new Promise((resolve) => {
      finish = resolve;
    });
  try {
    const request = api.request('/last-account');
    api.setAccessToken(token('teacher-b'));
    finish(response({ account: 'old' }));
    await assert.rejects(request, /계정이 변경/);
  } finally {
    globalThis.fetch = original;
  }
});
test('로그아웃 후 도착한 재발급 응답은 로그인 상태를 복원하지 않는다', async () => {
  const api = await client();
  api.setAccessToken(token('teacher-a'));
  const original = globalThis.fetch;
  let finish;
  globalThis.fetch = () =>
    new Promise((resolve) => {
      finish = resolve;
    });
  try {
    const request = api.reissueAccessToken();
    api.setAccessToken(null);
    finish(response({ accessToken: token('teacher-a', 2) }));
    await assert.rejects(request, /로그인 상태가 변경/);
    assert.equal(api.hasAccessToken(), false);
  } finally {
    globalThis.fetch = original;
  }
});

test('익명 세션을 반복해서 비워도 화면을 재생성하는 세션 알림은 한 번만 발생한다', async () => {
  const session = await import(
    url(
      (await readFile(new URL('../src/apis/session.ts', import.meta.url), 'utf8')) +
        `\n// anonymous ${Math.random()}`,
    )
  );
  let notifications = 0;
  session.subscribeSession(() => notifications++);
  session.updateSession(null);
  const revision = session.sessionRevision();
  session.updateSession(null);
  session.updateSession(null);
  assert.equal(session.sessionRevision(), revision);
  assert.equal(notifications, 1);
});
test('비로그인 재발급 실패 후 보호 API는 추가 네트워크 요청 없이 로그인 필요로 종료한다', async () => {
  const api = await client();
  const original = globalThis.fetch;
  const calls = [];
  let notifications = 0;
  api.subscribeAuthentication(() => notifications++);
  globalThis.fetch = async (path) => {
    calls.push(path);
    return response(null, 401);
  };
  try {
    await assert.rejects(api.request('/tutoring-drafts/current'));
    assert.equal(api.requiresLogin(), true);
    assert.equal(calls.filter((p) => p.endsWith('/reissue')).length, 1);
    const count = calls.length;
    for (let i = 0; i < 5; i++)
      await assert.rejects(api.request('/tutoring-drafts/current'), /로그인이 만료/);
    assert.equal(calls.length, count);
    api.setAccessToken(null);
    api.setAccessToken(null);
    assert.equal(notifications, 1);
  } finally {
    globalThis.fetch = original;
  }
});
test('동시에 만료된 요청은 재발급 한 번을 공유하고 실패 후 다시 갱신하지 않는다', async () => {
  const api = await client();
  const original = globalThis.fetch;
  let refreshes = 0,
    finish;
  globalThis.fetch = async (path) =>
    path.endsWith('/reissue')
      ? (refreshes++, await new Promise((resolve) => (finish = resolve)))
      : response(null, 401);
  try {
    const requests = Promise.allSettled([
      api.request('/one'),
      api.request('/two'),
      api.request('/three'),
    ]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    finish(response(null, 401));
    const results = await requests;
    assert.ok(results.every((r) => r.status === 'rejected'));
    assert.equal(refreshes, 1);
    assert.equal(api.requiresLogin(), true);
  } finally {
    globalThis.fetch = original;
  }
});
test('유효 토큰 재발급 후에도 401이면 만료 처리하고 다음 요청을 중단한다', async () => {
  const api = await client();
  api.setAccessToken(token('teacher-a'));
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (path) => {
    calls++;
    return path.endsWith('/reissue')
      ? response({ accessToken: token('teacher-a', 2) })
      : response(null, 401);
  };
  try {
    await assert.rejects(api.request('/student'));
    assert.equal(calls, 3);
    assert.equal(api.requiresLogin(), true);
    assert.equal(api.hasAccessToken(), false);
    await assert.rejects(api.request('/student'));
    assert.equal(calls, 3);
  } finally {
    globalThis.fetch = original;
  }
});
test('네트워크·서버 오류와 일반 403을 세션 만료로 처리하지 않는다', async () => {
  const api = await client();
  api.setAccessToken(token('teacher-a'));
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (path) => response(null, path.endsWith('/reissue') ? 503 : 401);
    await assert.rejects(api.request('/student'));
    assert.equal(api.requiresLogin(), false);
    assert.equal(api.hasAccessToken(), true);
    globalThis.fetch = async () => response(null, 403);
    await assert.rejects(api.request('/student'));
    assert.equal(api.requiresLogin(), false);
  } finally {
    globalThis.fetch = original;
  }
});
test('학부모 공개 요청은 로그인 필요 상태에서도 인증·재발급 없이 접근한다', async () => {
  const api = await client();
  api.setAccessToken(null);
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (path, options) => {
    calls.push({ path, options });
    return response(null, 401);
  };
  try {
    await assert.rejects(api.request('/links/public', { auth: false, credentials: 'omit' }));
    assert.equal(calls.length, 1);
    assert.equal(calls[0].options.credentials, 'omit');
    assert.equal(calls[0].options.headers.Authorization, undefined);
    assert.equal(api.requiresLogin(), true);
  } finally {
    globalThis.fetch = original;
  }
});
test('로그인 완료의 명시적 재발급은 만료 상태를 해제할 수 있다', async () => {
  const api = await client();
  api.setAccessToken(null);
  const original = globalThis.fetch;
  globalThis.fetch = async () => response({ accessToken: token('teacher-a') });
  try {
    await api.reissueAccessToken();
    assert.equal(api.requiresLogin(), false);
    assert.equal(api.hasAccessToken(), true);
  } finally {
    globalThis.fetch = original;
  }
});

test('늦게 도착한 401은 이미 갱신한 같은 계정 토큰을 재사용한다', async () => {
  const api = await client();
  const old = token('teacher-a', 1),
    renewed = token('teacher-a', 2);
  api.setAccessToken(old);
  const original = globalThis.fetch;
  const calls = [];
  let finishLate;
  globalThis.fetch = async (path, options) => {
    calls.push({ path, options });
    if (path.endsWith('/reissue')) return response({ accessToken: renewed });
    if (options.headers.Authorization === `Bearer ${renewed}`)
      return response({ owner: 'teacher-a' });
    if (path.endsWith('/late')) return new Promise((resolve) => (finishLate = resolve));
    return response(null, 401);
  };
  try {
    const late = api.request('/late');
    await api.request('/first');
    finishLate(response(null, 401));
    assert.deepEqual(await late, { owner: 'teacher-a' });
    assert.equal(calls.filter((v) => v.path.endsWith('/reissue')).length, 1);
    assert.equal(api.requiresLogin(), false);
  } finally {
    globalThis.fetch = original;
  }
});
test('권한 거부는 로그인 갱신이나 데이터 반환 없이 종료하고 본인 조회는 유지한다', async () => {
  const api = await client();
  api.setAccessToken(token('teacher-a'));
  const original = globalThis.fetch,
    calls = [];
  globalThis.fetch = async (path) => {
    calls.push(path);
    return path.endsWith('/other')
      ? new Response(JSON.stringify({ isSuccess: true, result: { name: '다른 계정 데이터' } }), {
          status: 403,
        })
      : response({ name: '본인 데이터' });
  };
  try {
    await assert.rejects(api.request('/other'), (e) => e.status === 403 && !('result' in e));
    assert.equal(calls.length, 1);
    assert.equal(api.requiresLogin(), false);
    assert.deepEqual(await api.request('/own'), { name: '본인 데이터' });
  } finally {
    globalThis.fetch = original;
  }
});
test('네트워크 단절은 한국어로 알리고 저장을 자동 재전송하지 않는다', async () => {
  const api = await client(),
    original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    throw new TypeError('Failed to fetch');
  };
  try {
    await assert.rejects(api.request('/list'), /네트워크 연결/);
    await assert.rejects(
      api.request('/save', { method: 'POST', body: { name: '김🙂<&>' } }),
      (e) => e instanceof TypeError && e.message.includes('저장 여부'),
    );
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = original;
  }
});
test('요청 시간 초과는 조회와 저장 결과 불확실성을 구분한다', async () => {
  const api = await client(),
    original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (_path, options) => {
    calls++;
    return new Promise((_, reject) =>
      options.signal.addEventListener(
        'abort',
        () => reject(new DOMException('aborted', 'AbortError')),
        { once: true },
      ),
    );
  };
  try {
    await assert.rejects(api.request('/slow', { timeoutMs: 5 }), /연결이 지연/);
    await assert.rejects(api.request('/save', { method: 'POST', timeoutMs: 5 }), /저장 여부/);
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = original;
  }
});
test('응답 본문 대기에도 시간 제한을 적용하고 사용자 취소는 오류 안내로 바꾸지 않는다', async () => {
  const api = await client(),
    original = globalThis.fetch;
  globalThis.fetch = async (_path, options) => ({
    status: 200,
    ok: true,
    json: () =>
      new Promise((_, reject) =>
        options.signal.addEventListener(
          'abort',
          () => reject(new DOMException('aborted', 'AbortError')),
          { once: true },
        ),
      ),
  });
  try {
    await assert.rejects(api.request('/slow-body', { timeoutMs: 5 }), /연결이 지연/);
    const controller = new AbortController(),
      pending = api.request('/cancel', { signal: controller.signal });
    controller.abort();
    await assert.rejects(pending, (e) => e.name === 'AbortError');
    let sent = false;
    globalThis.fetch = async () => {
      sent = true;
      return response({});
    };
    await assert.rejects(
      api.request('/cancelled', { signal: controller.signal }),
      (e) => e.name === 'AbortError',
    );
    assert.equal(sent, false);
  } finally {
    globalThis.fetch = original;
  }
});
test('네트워크 재발급 실패를 로그아웃으로 오인하지 않고 연결 복구 후 다시 갱신한다', async () => {
  const api = await client();
  api.setAccessToken(token('teacher-a'));
  const original = globalThis.fetch;
  let offline = true;
  globalThis.fetch = async (path) =>
    path.endsWith('/reissue')
      ? offline
        ? Promise.reject(new TypeError('offline'))
        : response({ accessToken: token('teacher-a', 2) })
      : response(null, 401);
  try {
    await assert.rejects(api.reissueAccessToken());
    assert.equal(api.requiresLogin(), false);
    offline = false;
    await api.reissueAccessToken();
    assert.equal(api.requiresLogin(), false);
    assert.equal(api.hasAccessToken(), true);
  } finally {
    globalThis.fetch = original;
  }
});

test('잘못된 재발급 응답은 기술 오류 대신 로그인 정보 확인 안내를 제공한다', async () => {
  const api = await client(),
    original = globalThis.fetch;
  globalThis.fetch = async () => response(null);
  try {
    await assert.rejects(
      api.reissueAccessToken(),
      (e) => e.code === 'INVALID_REISSUE_RESPONSE' && e.message.includes('로그인 정보'),
    );
    assert.equal(api.requiresLogin(), false);
  } finally {
    globalThis.fetch = original;
  }
});

test('400 응답의 이름·예금주 필드 오류를 보존하고 성공 본문의 이모지 메모는 바꾸지 않는다', async () => {
  const api = await client();
  const original = globalThis.fetch;
  const fields = {
    studentName: '학생 이름 오류',
    'student.name': '과외 학생 이름 오류',
    'account.accountHolder': '예금주 오류',
    invalid: ['배열'],
    empty: '',
  };
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        isSuccess: false,
        code: 'COMMON400',
        message: '입력값을 확인해 주세요.',
        result: fields,
      }),
      { status: 400 },
    );
  try {
    await assert.rejects(
      api.request('/test', { auth: false, method: 'POST', body: {} }),
      (error) => {
        assert.equal(error.message, '입력값을 확인해 주세요.');
        for (const field of ['studentName', 'student.name', 'account.accountHolder'])
          assert.equal(api.apiFieldError(error, field), fields[field]);
        assert.equal(api.apiFieldError(error, 'invalid'), undefined);
        assert.equal(api.apiFieldError(error, 'empty'), undefined);
        assert.equal(api.apiFieldError(error, 'toString'), undefined);
        return true;
      },
    );
    assert.equal(
      api.apiFieldError(new api.ApiError(500, 'ERROR', '실패', fields), 'studentName'),
      undefined,
    );
    globalThis.fetch = async () => response({ memo: '상담 🙂 메모' });
    assert.deepEqual(await api.request('/test', { auth: false }), { memo: '상담 🙂 메모' });
  } finally {
    globalThis.fetch = original;
  }
});
