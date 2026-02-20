import { AsyncLocalStorage } from 'node:async_hooks';

export interface UserContext {
  userId: string;
  userName: string;
}

const asyncLocalStorage = new AsyncLocalStorage<UserContext>();

export function runWithUserContext<T>(ctx: UserContext, fn: () => T): T {
  return asyncLocalStorage.run(ctx, fn);
}

export function getUserContext(): UserContext | undefined {
  return asyncLocalStorage.getStore();
}
