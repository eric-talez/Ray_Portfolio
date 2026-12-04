/** Join a site base ("/" or "/ray") and a path with exactly one slash between. */
export function joinBase(base: string, path: string): string {
  return base.replace(/\/+$/, '') + '/' + path.replace(/^\/+/, '');
}

export const withBase = (path: string): string => joinBase(import.meta.env.BASE_URL, path);
