type Status = 'idle' | 'saving' | 'saved' | 'error';

/** 덮어쓰기 요청을 직렬화하고, 진단 시작 전에 대기·진행 중 저장을 취소합니다. */
export function createDraftSaver<T>(
  save: (value: T, signal: AbortSignal) => Promise<unknown>,
  onStatus: (status: Status) => void,
  delay = 600,
) {
  let disposed = false;
  const notify = (status: Status) => {
    if (!disposed) onStatus(status);
  };
  let pending: { value: T } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<boolean> | null = null;
  let controller: AbortController | null = null;
  let paused = false;
  let version = 0;

  function clearTimer() {
    clearTimeout(timer);
    timer = undefined;
  }
  function flush(): Promise<boolean> {
    clearTimer();
    if (running) return running;
    if (paused || !pending) return Promise.resolve(true);
    notify('saving');
    const owner = version;
    running = (async () => {
      while (pending && !paused && owner === version) {
        const next = pending;
        pending = null;
        controller = new AbortController();
        try {
          await save(next.value, controller.signal);
        } catch {
          if (owner !== version) return false;
          pending ??= next;
          notify('error');
          return false;
        }
      }
      if (owner === version && !paused) notify('saved');
      return true;
    })().finally(() => {
      running = null;
      controller = null;
    });
    return running;
  }
  function update(value: T) {
    if (paused) return;
    pending = { value };
    notify('saving');
    clearTimer();
    timer = setTimeout(() => void flush(), delay);
  }
  async function cancel() {
    paused = true;
    const canceledVersion = ++version;
    clearTimer();
    pending = null;
    controller?.abort();
    await running;
    if (version === canceledVersion && paused) notify('idle');
  }
  return {
    update,
    flush,
    cancel,
    dispose() {
      disposed = true;
      void cancel();
    },
    resume() {
      disposed = false;
      paused = false;
    },
  };
}
