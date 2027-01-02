export const editorialCategories = ["World-Affairs", "Money", "Geography", "Entertainment", "Celebrity", "Science"] as const;
export const legacyCategories = ["World", "Politics", "Business", "Technology", "Culture"] as const;
export const categories = [...legacyCategories, ...editorialCategories] as const;
export const categoryRoutes = categories.filter((category) => category !== "Geography");

const labels: Record<string, string> = {
  Culture: "Incredible Stories",
  "World-Affairs": "World Affairs",
  Money: "Money & the Future",
  Entertainment: "Beyond the Screen",
  Celebrity: "Celebrity & Pop Culture",
  Science: "Science & Mysteries",
};
const navLabels: Record<string, string> = {
  "World-Affairs": "World Affairs", Money: "Money", Geography: "Geography",
  Entertainment: "Film & TV", Celebrity: "Celebrity", Science: "Science",
};
export function categoryLabel(category: string): string {
  return labels[category] ?? category;
}
export function navLabel(category: string): string {
  return navLabels[category] ?? categoryLabel(category);
}
export function categoryPath(category: string): string {
  return category === "Geography" ? "/geography/" : `/c/${category.toLowerCase()}/`;
}
