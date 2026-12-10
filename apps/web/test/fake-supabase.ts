// Minimal chainable stand-in for the Supabase query builder, for loader and action tests.
// Each `from(table)` call resolves to the next queued result for that table.
type Result = { data: unknown; error: { message: string } | null; count?: number | null };

export type FakeSupabase = ReturnType<typeof fakeSupabase>;

export function fakeSupabase(results: Record<string, Result[]>) {
  const calls: { table: string; ops: [string, unknown[]][] }[] = [];
  const storage = {
    upload: async () => ({ error: null as { message: string } | null }),
    remove: async () => ({ error: null }),
  };
  function from(table: string) {
    const call = { table, ops: [] as [string, unknown[]][] };
    calls.push(call);
    const queue = results[table] ?? [];
    const builder: Record<string, unknown> = {};
    for (const op of [
      "select",
      "eq",
      "is",
      "order",
      "limit",
      "insert",
      "update",
      "upsert",
      "delete",
      "not",
      "in",
      "maybeSingle",
      "single",
    ]) {
      builder[op] = (...args: unknown[]) => {
        call.ops.push([op, args]);
        return builder;
      };
    }
    builder.then = (resolve: (r: Result) => unknown) => resolve(queue.shift() ?? { data: [], error: null });
    return builder;
  }
  return { from, storage: { from: () => storage }, calls, storageApi: storage };
}
