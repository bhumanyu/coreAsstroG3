export interface AdapterLifecycle<T> {
  ensure(): Promise<T>;
  isReady(): boolean;
  require(): T;
}

export function createAdapterLifecycle<T>(
  initialize: () => Promise<T>,
  notReadyMessage: string
): AdapterLifecycle<T> {
  let adapterPromise: Promise<T> | undefined;
  let resolvedAdapter: T | undefined;
  let initializationFailed = false;
  let initializationError: unknown;

  return {
    ensure(): Promise<T> {
      if (!adapterPromise) {
        adapterPromise = Promise.resolve().then(initialize).then(
          adapter => {
            resolvedAdapter = adapter;
            return adapter;
          },
          (error: unknown) => {
            initializationFailed = true;
            initializationError = error;
            throw error;
          }
        );
      }
      return adapterPromise;
    },
    isReady(): boolean {
      return resolvedAdapter !== undefined;
    },
    require(): T {
      if (resolvedAdapter !== undefined) return resolvedAdapter;
      if (initializationFailed) {
        throw initializationError instanceof Error
          ? initializationError
          : new Error(`Swiss Ephemeris initialization failed: ${String(initializationError)}`);
      }
      throw new Error(notReadyMessage);
    }
  };
}
