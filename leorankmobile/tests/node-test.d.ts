declare module 'node:test' {
  export function describe(name: string, fn: () => void | Promise<void>): void;
  export function it(name: string, fn: () => void | Promise<void>): void;
}

declare module 'node:assert/strict' {
  function ok(value: unknown, message?: string): asserts value;
  function equal<T>(actual: unknown, expected: T, message?: string): asserts actual is T;
  function match(actual: string, regexp: RegExp, message?: string): void;
  function rejects(
    block: () => Promise<unknown>,
    error: (err: unknown) => boolean
  ): Promise<void>;

  const assertStrict: {
    ok: typeof ok;
    equal: typeof equal;
    match: typeof match;
    rejects: typeof rejects;
  };
  export default assertStrict;
}
