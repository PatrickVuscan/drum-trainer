export function createLogger(source: string) {
  const prefix = `[${source}]`;

  // Bind instead of wrapping calls so DevTools links to the caller's file/line.
  // Resolve the current console method to support test spies and console tools.
  return {
    get log() {
      return console.log.bind(console, prefix);
    },
    get error() {
      return console.error.bind(console, prefix);
    },
  };
}
