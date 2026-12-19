import heartbreaker from "../../assets/portfolio/heartbreaker-website-2026-12-19.webp";
export const projectMedia = { "heartbreaker-website-2026-12-19": heartbreaker };
export function resolveProjectMedia(id: string) {
  const media = projectMedia[id as keyof typeof projectMedia];
  if (!media) throw Error("Approved project image is missing: " + id);
  return media;
}
