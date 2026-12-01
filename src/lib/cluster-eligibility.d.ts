export const HOT_CLUSTER_KEYS: Set<string>;
export function normalizeCitySlug(city: string): string;
export function isIndexableCluster(citySlugStr: string, specialty: string, doctorCount: number): boolean;
export function getThinClusterPaths(rootDir?: string): Set<string>;
