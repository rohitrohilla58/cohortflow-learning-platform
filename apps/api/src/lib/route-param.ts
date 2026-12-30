/** Normalise Express 5 route parameters for single-segment UUID/slug routes. */
export function routeParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}
