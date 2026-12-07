/** URL/id-safe slug: lowercase, hyphen separated, no leading/trailing hyphen. */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Document ids cannot contain "/", so the slug is the id suffix. */
export function idFromSlug(prefix: string, value: string): string {
  return `${prefix}_${slugify(value).replace(/-/g, "_")}`;
}
