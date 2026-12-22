export function createLifecycle() {
  const cleanups: (() => void)[] = [];
  let disposed = false;

  return {
    addCleanup(cleanup: () => void): void {
      if (disposed) {
        cleanup();
      } else {
        cleanups.push(cleanup);
      }
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;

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
