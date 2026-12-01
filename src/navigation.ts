export const pageRoutes = {
  Explore: '/explore',
  'Campus map': '/map',
  Directory: '/directory',
  'Indoor wayfinding': '/indoor',
  'AI assistant': '/assistant',
  'Facility finder': '/facilities',
  'Faculty finder': '/faculty',
} as const;
export type PageName = keyof typeof pageRoutes;
export const pages = Object.keys(pageRoutes) as PageName[];
export function pageFromPath(pathname: string): PageName {
  return (Object.entries(pageRoutes).find(([, path]) => path === pathname)?.[0] as PageName | undefined) ?? 'Explore';
}
