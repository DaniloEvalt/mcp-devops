export interface UserContext {
  userId: string;
  userName: string;
}

let currentContext: UserContext | undefined;

export function setGlobalUserContext(ctx: UserContext): void {
  currentContext = ctx;
}

export function getUserContext(): UserContext | undefined {
  return currentContext;
}
