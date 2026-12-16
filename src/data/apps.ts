import potionProduct from "../../marketing/products/cursed-potion-lab.json";
const potionAvailable = potionProduct.release.status === "released" && Boolean((potionProduct.release as {verifiedAt?:string}).verifiedAt);
import type { ImageMetadata } from "astro";
import beforeAfterArtwork from "../assets/before-after-studio/demo-artwork.png";
import beforeAfterIcon from "../assets/before-after-studio/app-icon.png";

import stuffBanner from "../assets/wheres-my-stuff/banner.png";
import stuffIcon from "../assets/wheres-my-stuff/icon.png";

import spinIcon from "../assets/spinreel/icon.png";
import spinBanner from "../assets/spinreel/banner.png";

import windowsIcon from "../assets/cursed-gem-windows/ggw-app-icon-v3.png";
import windowsBanner from "../assets/cursed-gem-windows/banner-ggw-v2.webp";

import flashIcon from "../assets/tattoo-flash-sheet-maker/icon.png";
import flashBanner from "../assets/tattoo-flash-sheet-maker/banner.png";

import mosaicsBanner from "../assets/cursed-gem-mosaics/banner.webp";
import mosaicsIcon from "../assets/cursed-gem-mosaics/ggm-app-icon-v1.png";
import potionsBanner from "../assets/cursed-potion-lab/epl-gaming-banner-v2.png";
import potionsWordmark from "../assets/epl-wordmark-v1.png";
import potionsIcon from "../assets/cursed-potion-lab/epl-app-icon-v3.png";

import stencilIcon from "../assets/tattoo-stencil-maker/icon.png";

export const categories = [
  {
    id: "games",
    name: "Games",
    description: "Curious worlds and games with a character of their own.",
  },
  {
    id: "photo-apps",
    name: "Photo Apps",
    description: "Creative tools for the images you make.",
  },
  {
    id: "tattoo-apps",
    name: "Tattoo Apps",
    description:
      "A dedicated space for tattoo-focused apps as the collection grows.",
  },
  {
    id: "everyday-tools",
    name: "Everyday Tools",
    description:
      "Useful tools for organizing the things you live and work with.",
  },
] as const;
export type CategoryId = (typeof categories)[number]["id"];

export interface App {
  slug: string;
  name: string;
  status:
    | "Available on Google Play"
    | "In Google Play review"
    | "Coming Soon"
    | "In Development"
    | "Planned";
  category: string;
  categoryId: CategoryId;
  platform: "Android";
  description: string;
  href?: string;
  storeUrl?: string;
  artwork?: ImageMetadata;
  icon?: ImageMetadata;
  wordmark?: ImageMetadata;
  screenshots?: { src: string; alt: string }[];
}
export const apps: App[] = [
  {
    slug: "cursed-gem-windows",
    name: "Gothic Gem Windows",
    status: "Available on Google Play",
    storeUrl: "https://play.google.com/store/apps/details?id=com.velvetandpixel.cursedgemwindows",
    category: "Puzzle Game",
    categoryId: "games",
    platform: "Android",
    description:
      "Find your light. Explore nine gothic chapels and intricate Grand Restorations, with Peaceful and Challenge play.",
    href: "apps/cursed-gem-windows/",
    artwork: windowsBanner,
    icon: windowsIcon,
  },
  {
    slug: "cursed-potion-lab",
    name: "Enchanted Potion Lab",
    wordmark: potionsWordmark,
    status: potionAvailable ? "Available on Google Play" : "Coming Soon",
    ...(potionAvailable ? {storeUrl:potionProduct.googlePlayUrl} : {}),
    category: "Potion Mixing & Discovery",
    categoryId: "games",
    platform: "Android",
    description:
      "Pour. Stir. Discover. Pour luminous liquids, stir in sparkling ingredients, and discover curious potions—with some unusual company.",
    href: "apps/cursed-potion-lab/",
    icon: potionsIcon,
    artwork: potionsBanner,
  },
  {
    slug: "wheres-my-stuff",
    name: "Where’s My Stuff Inventory",
    status: "Available on Google Play",
    storeUrl:
      "https://play.google.com/store/apps/details?id=com.velvetandpixel.wheresmystuff",
    category: "Organization & Everyday Tools",
    categoryId: "everyday-tools",
    platform: "Android",
    description:
      "Remember what you own and where you put it. Organize items with photos, tags and nested places, then find them with search.",
    href: "apps/wheres-my-stuff/",
    icon: stuffIcon,
    artwork: stuffBanner,
  },
  {
    slug: "before-after-studio",
    name: "Before & After Studio",
    status: "Available on Google Play",
    storeUrl:
      "https://play.google.com/store/apps/details?id=com.velvetandpixel.beforeafterstudio",
    category: "Photo & Creative Tools",
    categoryId: "photo-apps",
    platform: "Android",
    description: "Create polished before-and-after photo comparisons.",
    href: "apps/before-after-studio/",
    artwork: beforeAfterArtwork,
    icon: beforeAfterIcon,
  },
  {
    slug: "cursed-gem-mosaics",
    name: "Gilded Gem Mosaics",
    status: "Coming Soon",
    category: "Jewel Placement Puzzle",
    categoryId: "games",
    platform: "Android",
    description:
      "Piece together a little magic. Fit luminous crystals into ornate mosaics across three Art Nouveau worlds.",
    href: "apps/cursed-gem-mosaics/",
    icon: mosaicsIcon,
    artwork: mosaicsBanner,
  },
  {
    slug: "tattoo-flash-sheet-maker",
    name: "Tattoo Flash Sheet Maker",
    status: "Available on Google Play",
    storeUrl:
      "https://play.google.com/store/apps/details?id=com.velvetandpixel.tattooflashsheetmaker",
    category: "Tattoo & Creative Tools",
    categoryId: "tattoo-apps",
    platform: "Android",
    description:
      "Organize your tattoo artwork, arrange polished flash sheets, add prices and availability labels, and export for print or sharing.",
    href: "apps/tattoo-flash-sheet-maker/",
    icon: flashIcon,
    artwork: flashBanner,
  },
  {
    slug: "tattoo-stencil-maker",
    href: "apps/tattoo-stencil-maker/",
    icon: stencilIcon,
    name: "Tattoo Stencil Maker",
    status: "In Development",
    category: "Tattoo & Creative Tools",
    categoryId: "tattoo-apps",
    platform: "Android",
    description:
      "Turn imported artwork into black-and-white tattoo stencils. Compare detail presets, mirror your design, and prepare PNG or print-sized PDF output.",
  },
  {
    slug: "spinreel",
    name: "SpinReel Photo Video Maker",
    status: "Available on Google Play",
    storeUrl:
      "https://play.google.com/store/apps/details?id=com.velvetandpixel.spinreel",
    category: "Video & Creative Tools",
    categoryId: "photo-apps",
    platform: "Android",
    description:
      "Turn photos into suspenseful reveal videos with custom pacing, sound and final-photo effects.",
    href: "apps/spinreel/",
    icon: spinIcon,
    artwork: spinBanner,
  },
];
export const url = (path = "") =>
  `${import.meta.env.BASE_URL.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
