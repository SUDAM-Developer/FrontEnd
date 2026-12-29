/** 공유 이미지 확인도 무한 대기하지 않으며, 취소 시 함께 중단합니다. */
export async function prepareShareImage(url: string, signal: AbortSignal, timeoutMs = 10_000) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal.aborted) cancel();
  else signal.addEventListener('abort', cancel, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const cancelled = () => {
    const error = new Error('공유 준비를 취소했어요.');
    error.name = 'AbortError';
    return error;
  };
  try {
    if (controller.signal.aborted) throw cancelled();
    const response = await fetch(url, {
      method: 'HEAD',
      credentials: 'omit',
      signal: controller.signal,
    });
    if (controller.signal.aborted) throw cancelled();
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/'))
      throw new Error('공유 이미지를 아직 열 수 없어요. 최신 배포가 완료된 뒤 다시 시도해 주세요.');
  } catch (error) {
    if (signal.aborted) throw error;
    if (timedOut || error instanceof TypeError)
      throw new Error('공유 이미지를 확인하지 못했어요. 네트워크를 확인한 뒤 다시 시도해 주세요.', {
        cause: error,
      });
    throw error;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
  }
}
