// Supabase responses are a union: `{ data: T; error: null } | { data: null; error }`.
// These helpers are generic over the whole response so `T` survives that union.
type QueryResult = { data: unknown; error: { message: string } | null };
type Data<R extends QueryResult> = NonNullable<R["data"]>;

/** Returns the rows of a Supabase query, throwing a labelled error on failure. */
export function unwrap<R extends QueryResult>(result: R, label: string): Data<R> {
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  if (result.data === null || result.data === undefined) throw new Error(`${label}: no data returned`);
  return result.data;
}

/** Like `unwrap`, for `.maybeSingle()` queries where "no row" is a valid answer. */
export function unwrapMaybe<R extends QueryResult>(result: R, label: string): Data<R> | null {
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data ?? null;
}
