/** Standalone destinations for apps, games and professional software suites.
 * Keep a destination inactive until its public production URL has been checked.
 * Website publication is independent of app/store availability.
 */
export interface ProductWebsite {
  id: string;
  name: string;
  url: string;
  publication: "awaiting-publication" | "verified-live";
  migration?: { targetUrl: string; status: "pending-dns" | "complete"; legacyUrl: string };
  verification: { checkedAt: string; httpStatus: number; finalUrl: string };
}
export const productWebsites: readonly ProductWebsite[] = [
  {
    id: "cursed-potion-lab",
    name: "Enchanted Potion Lab",
    url: "https://potionlab.velvetandpixel.com/",
    publication: "awaiting-publication",
    verification: { checkedAt: "2026-12-09", httpStatus: 404, finalUrl: "https://potionlab.velvetandpixel.com/" },
  },
  {
    id: "cursed-gem-windows",
    name: "Gothic Gem Windows",
    url: "https://cursedgemwindows.velvetandpixel.com/",
    publication: "verified-live",
    migration: { targetUrl: "https://gothicgemwindows.velvetandpixel.com/", status: "pending-dns", legacyUrl: "https://cursedgemwindows.velvetandpixel.com/" },
    verification: {
      checkedAt: "2026-12-07",
      httpStatus: 200,
      finalUrl: "https://cursedgemwindows.velvetandpixel.com/",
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
