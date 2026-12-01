import fs from "node:fs";
import path from "node:path";

export const HOT_CLUSTER_KEYS = new Set([
  "belgrade:pediatrician",
  "belgrade:dentist",
  "belgrade:ultrasound_diagnostics",
  "novi-sad:pediatrician",
  "novi-sad:dentist",
  "novi-sad:ultrasound_diagnostics",
]);

export function normalizeCitySlug(city) {
  return String(city || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Determines whether a /cities/[city]/[specialty]/ cluster page has enough depth
 * for search engine indexation and inclusion in sitemap-0.xml.
 */
export function isIndexableCluster(citySlugStr, specialty, doctorCount) {
  const normCity = normalizeCitySlug(citySlugStr);
  const normSpec = String(specialty || "").toLowerCase().trim();
  if (normCity === "belgrade" || normCity === "novi-sad") {
    return doctorCount > 0;
  }
  if (HOT_CLUSTER_KEYS.has(`${normCity}:${normSpec}`)) {
    return true;
  }
  return doctorCount >= 2;
}

/**
 * Scans src/data/doctors/*.json and returns /cities/[city]/[spec]/ paths
 * that should be excluded from sitemap-0.xml to preserve crawl budget.
 */
export function getThinClusterPaths(rootDir = process.cwd()) {
  const dataDir = path.resolve(rootDir, "src", "data", "doctors");
  const excluded = new Set();
  if (!fs.existsSync(dataDir)) return excluded;

  const counts = new Map();
  for (const file of fs.readdirSync(dataDir)) {
    if (!file.endsWith(".json")) continue;
    try {
      const doc = JSON.parse(fs.readFileSync(path.join(dataDir, file), "utf8"));
      if (doc.hidden || !doc.city) continue;
      const cSlug = normalizeCitySlug(doc.city);
      for (const spec of doc.specializations || []) {
        const cleanSpec = String(spec || "").trim();
        if (!cleanSpec) continue;
        const key = `${cSlug}::${cleanSpec}`;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    } catch {
      // Malformed doctor files are handled by schema validation during build
    }
  }

  for (const [key, count] of counts.entries()) {
    const [cSlug, spec] = key.split("::");
    if (!isIndexableCluster(cSlug, spec, count)) {
      excluded.add(`/cities/${cSlug}/${spec}/`);
    }
  }
  return excluded;
}
