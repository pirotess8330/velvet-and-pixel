/** Standalone destinations for apps, games and professional software suites.
 * Keep a destination inactive until its public production URL has been checked.
 * Website publication is independent of app/store availability.
 */
export interface ProductWebsite {
  id: string;
  name: string;
  url: string;
  publication: "awaiting-publication" | "verified-live";
  verification: { checkedAt: string; httpStatus: number; finalUrl: string };
}
export const productWebsites: readonly ProductWebsite[] = [
  {
    id: "cursed-gem-windows",
    name: "Cursed Gem Windows",
    url: "https://pirotess8330.github.io/cursed-gem-windows-website/",
    publication: "awaiting-publication",
    verification: {
      checkedAt: "2026-12-02",
      httpStatus: 404,
      finalUrl: "https://pirotess8330.github.io/cursed-gem-windows-website/",
    },
  },
];
export const getProductWebsite = (id: string) =>
  productWebsites.find((site) => site.id === id);
export const isPublicWebsite = (site: ProductWebsite | undefined) =>
  Boolean(
    site?.publication === "verified-live" &&
    site.verification.httpStatus === 200 &&
    site.verification.finalUrl === site.url,
  );
