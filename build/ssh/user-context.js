import { AsyncLocalStorage } from 'node:async_hooks';
const asyncLocalStorage = new AsyncLocalStorage();
export function runWithUserContext(ctx, fn) {
    return asyncLocalStorage.run(ctx, fn);
}
export function getUserContext() {
    return asyncLocalStorage.getStore();
}
//# sourceMappingURL=user-context.js.map