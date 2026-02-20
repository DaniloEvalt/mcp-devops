export interface UserContext {
    userId: string;
    userName: string;
}
export declare function runWithUserContext<T>(ctx: UserContext, fn: () => T): T;
export declare function getUserContext(): UserContext | undefined;
//# sourceMappingURL=user-context.d.ts.map