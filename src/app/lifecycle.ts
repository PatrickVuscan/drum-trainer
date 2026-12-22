export function createLifecycle() {
  const cleanups: (() => void)[] = [];
  const controller = new AbortController();
  const { signal } = controller;

  return {
    signal,
    addCleanup(cleanup: () => void): void {
      if (signal.aborted) {
        cleanup();
      } else {
        cleanups.push(cleanup);
      }
    },
    dispose(this: void): void {
      if (signal.aborted) return;
      // Invalidate pending work and remove signal-bound listeners before cleanup.
      controller.abort();

      // Release dependent resources first; one failure must not skip the rest.
      const errors: unknown[] = [];
      for (const cleanup of cleanups.reverse()) {
        try {
          cleanup();
        } catch (error) {
          errors.push(error);
        }
      }
      cleanups.length = 0;

      if (errors.length) {
        throw new AggregateError(errors, "Application cleanup failed.");
      }
    },
  };
}
