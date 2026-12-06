type Level = "info" | "warn" | "error";
type Metadata = Record<string, string | number | boolean | null | undefined>;
type SerializedError = { name: string; message: string; stack?: string };

const serializeError = (error: unknown): SerializedError =>
  error instanceof Error
    ? { name: error.name, message: error.message, stack: error.stack }
    : { name: "NonError", message: String(error) };

const write = (
  level: Level,
  message: string,
  metadata: Metadata,
  error?: SerializedError,
) => {
  const line = JSON.stringify({
    time: new Date().toISOString(),
    level,
    app: "sync-server",
    message,
    ...metadata,
    ...(error && { error }),
  });
  if (level === "info") console.log(line);
  else console.error(line);
};

const createLogger = (metadata: Metadata, error?: SerializedError) => ({
  info: (message: string) => write("info", message, metadata, error),
  warn: (message: string) => write("warn", message, metadata, error),
  error: (message: string) => write("error", message, metadata, error),
  withMetadata: (extra: Metadata) =>
    createLogger({ ...metadata, ...extra }, error),
  withError: (cause: unknown) => createLogger(metadata, serializeError(cause)),
});

/** One JSON object per line: info on stdout, warnings and errors on stderr. */
export const logger = createLogger({});
