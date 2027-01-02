export function sortPostsNewest<T extends { id: string; data: { publishDate: string; publishTime?: string } }>(posts: T[]): T[] {
  return [...posts].sort((a, b) => {
    const aPublished = `${a.data.publishDate}T${a.data.publishTime ?? "00:00"}`;
    const bPublished = `${b.data.publishDate}T${b.data.publishTime ?? "00:00"}`;
    return bPublished.localeCompare(aPublished) || b.id.localeCompare(a.id);
  });
}

export function belongsToSection(
  post: { data: { category: string; tags: string[] } },
  section: string,
): boolean {
  const normalizedSection = section.trim().toLowerCase();
  const category = post.data.category.toLowerCase();
  const tags = new Set(post.data.tags.map((tag) => tag.trim().toLowerCase()));
  const exact = category === normalizedSection || tags.has(normalizedSection);
  // Preserve all legacy archive membership. New editorial sections surface
  // relevant historic stories without touching their original metadata.
  const geography = category === "geography" || ["geography", "borders", "mercator projection"].some((tag) => tags.has(tag));
  if (normalizedSection === "geography") return geography;
  if (normalizedSection === "world-affairs") return exact || (!geography && ["world", "politics"].includes(category));
  if (normalizedSection === "money") return exact || (!geography && ["business", "technology"].includes(category));
  if (normalizedSection === "entertainment") return exact || ["film", "television", "gaming", "film theory"].some((tag) => tags.has(tag));
  if (normalizedSection === "celebrity") return exact || tags.has("warren buffett");
  if (normalizedSection === "science") return exact || ["earth science", "geology", "ecology", "astronomy", "archaeology", "space science"].some((tag) => tags.has(tag));
  return exact;
}

export function selectLeadPost<T extends { data: { featured?: boolean } }>(posts: T[]): T | undefined {
  return posts.find((post) => post.data.featured) ?? posts[0];
}
