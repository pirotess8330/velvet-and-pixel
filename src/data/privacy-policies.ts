// Keep policy titles aligned with their published pages; policy URLs stay stable.
export const privacyPolicies = [
  { name: "Before & After Studio", path: "privacy/before-after-studio/" },
  { name: "Enchanted Potion Lab", path: "https://potionlab.velvetandpixel.com/privacy/" },
  { name: "Gilded Gem Mosaics", path: "privacy/cursed-gem-mosaics/" },
  { name: "Gothic Gem Windows", path: "privacy/cursed-gem-windows/" },
  { name: "Website SEO & Index Checker", path: "privacy/indexpilot/" },
  { name: "Social HQ", path: "privacy/social-media-manager/" },
  { name: "SpinReel Photo Video Maker", path: "spinreel/privacy/" },
  { name: "Tattoo Flash Sheet Maker", path: "privacy/tattoo-flash-organizer/" },
  { name: "Where’s My Stuff Inventory", path: "privacy/wheres-my-stuff/" },
].sort((a, b) => a.name.localeCompare(b.name, "en"));
