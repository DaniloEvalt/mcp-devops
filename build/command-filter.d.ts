interface FilterResult {
    blocked: boolean;
    rule?: string;
    pattern?: string;
}
export declare function isCommandBlocked(command: string): FilterResult;
export declare function invalidateFilterCache(): void;
export {};
//# sourceMappingURL=command-filter.d.ts.map