/**
 * Row ids are Postgres UUIDs. Anything else in a URL or body can't match a row, and passing
 * it to the database would fail with a type error (a 500), so it is filtered out first.
 */
export const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
