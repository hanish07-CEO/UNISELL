/** True for fabric entries that say nothing useful, like "fabric" or "mixed". */
export function isVagueMaterial(material: string): boolean {
  return /^(mixed?|mixed fabric|mix fabric|fabrics?|cloth|material|normal|good|any|other|others|na|n\/a|none|unknown)$/i.test(
    material.trim()
  );
}
