// Typed readers for FormData. They never return `File`, so callers can't stringify one
// by accident, and they normalise blank inputs the same way everywhere.

/** Trimmed text value, or "" when the field is missing or is a file. */
export function formText(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

/** Trimmed text value, or null when the field is missing, blank or a file. */
export function formOptionalText(form: FormData, name: string): string | null {
  const value = formText(form, name);
  return value === "" ? null : value;
}

/** True when an HTML checkbox with this name was checked. */
export function formCheckbox(form: FormData, name: string): boolean {
  return form.get(name) === "on";
}

/** A delimited text field split into trimmed, non-empty items. */
export function formList(form: FormData, name: string, separator = ","): string[] {
  return formText(form, name)
    .split(separator)
    .map((item) => item.trim())
    .filter((item) => item !== "");
}

/** The uploaded file for this field, or null if none was sent. */
export function formFile(form: FormData, name: string): File | null {
  const value = form.get(name);
  return value instanceof File ? value : null;
}

/** A server action bound to a plain `<form action>`. Pass these to components as props. */
export type FormAction = (form: FormData) => Promise<void>;

/** A server action used with `useActionState`: takes the previous state, returns the next. */
export type FormStateAction<S> = (previous: S, form: FormData) => Promise<S>;
