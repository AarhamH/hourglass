import { z } from "zod";

export type EnvSource = Readonly<Record<string, string | undefined>>;

/**
 * Validates a slice of environment variables. Throws one error naming every bad key,
 * so a misconfigured deploy fails loudly instead of passing `undefined` downstream.
 */
export function readEnv<S extends z.ZodRawShape>(shape: S, source: EnvSource): z.infer<z.ZodObject<S>> {
  const result = z.object(shape).safeParse(source);
  if (!result.success) {
    const keys = [...new Set(result.error.issues.map((i) => i.path.join(".")))].join(", ");
    throw new Error(`Missing or invalid environment variables: ${keys}`);
  }
  return result.data;
}

export const nonEmpty = z.string().trim().min(1);
