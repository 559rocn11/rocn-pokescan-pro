import { PokemonCard, UserProfile } from '../types/pokemon';

export const INITIAL_USER_PROFILES: UserProfile[] = [
  {
    id: "user-1",
    username: "Ash Ketchum",
    handle: "ash_pallet",
    avatar: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&auto=format&fit=crop&q=80",
    bio: "Pokemon Master & vintage enthusiast. Looking for Surging Sparks Pikachu ex & vintage Holos!",
    level: 42,
    badges: ["Master Collector", "Slab Vault King", "151 Completer", "Top Trader"],
    wishlist: ["Umbreon VMAX Alt Art", "Gengar VMAX", "Mew ex Bubble Mew"],
    totalScans: 128,
    joinedDate: "2024-01-15"
  },
  {
    id: "user-2",
    username: "Red Champion",
    handle: "red_mt_silver",
    avatar: "https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=120&auto=format&fit=crop&q=80",
    bio: "Silent collector. High-end modern SIRs and PSA 10 slabs only.",
    level: 50,
    badges: ["Pristine 10 Hunter", "Grail Keeper"],
    wishlist: ["Charizard ex 199/165 PSA 10", "Giratina VSTAR GG69"],
    totalScans: 310,
    joinedDate: "2023-11-01"
  }
];

export const INITIAL_VAULT_CARDS: PokemonCard[] = [
  {
    id: "v-card-1",
    name: "Charizard ex",
    set: "151",
    setId: "sv3pt5",
    series: "Scarlet & Violet",
    number: "199/165",
    artist: "AKIRA EGAWA",
    rarity: "Special Illustration Rare",
    releaseYear: 2023,
    image: "https://images.pokemontcg.io/sv3pt5/199_hires.png",
    cardType: "Fire",
    hp: 330,
    variant: "SECRET_RARE",
    isSlab: true,
    slabDetails: {
      company: "PSA",
      grade: 10,
      label: "GEM MT 10",
      certNumber: "78491024",
      subgrades: {
        centering: 10,
        corners: 10,
        edges: 10,
        surface: 10
      }
    },
    condition: "MINT",
    conditionScores: {
      centeringLR: "50/50",
      centeringTB: "51/49",
      corners: 10,
      edges: 10,
      surface: 10,
      estimatedGrade: "PSA 10 (Gem Mint)",
      gradeNumber: 10,
      conditionSummary: "Flawless quad-10 centering, perfectly razor cut corners, pristine surface."
    },
    prices: {
      rawMarket: 145.00,
      rawNearMint: 145.00,
      rawLightlyPlayed: 122.00,
      psa10: 420.00,
      psa9: 175.00,
      psa8: 130.00,
      bgs10: 950.00,
      cgc10: 390.00,
      boughtPrice: 280.00
    },
    pullScore: 96,
    estimatedOdds: "1 in 180 packs (~5 Booster Boxes)",
    pokedexEntry: "It spits fire that is hot enough to melt boulders. It may cause forest fires by blowing flames.",
    attacks: [
      { name: "Brave Wing", damage: "60+", text: "This attack does 100 more damage if this Pokémon has damage counters." },
      { name: "Explosive Vortex", damage: "330", text: "Discard 3 Energy from this Pokémon." }
    ],
    tags: ["Personal Grail", "151 Set", "Graded Slab"],
    forTrade: false,
    isGrail: true,
    dateAdded: "2024-02-10",
    notes: "Acquired at local card show. Fresh PSA return."
  },
  {
    id: "v-card-2",
    name: "Pikachu ex",
    set: "Surging Sparks",
    setId: "sv08",
    series: "Scarlet & Violet",
    number: "238/191",
    artist: "GIDORA",
    rarity: "Special Illustration Rare",
    releaseYear: 2024,
    image: "https://images.pokemontcg.io/sv8/238_hires.png",
    cardType: "Lightning",
    hp: 200,
    variant: "SECRET_RARE",
    isSlab: false,
    condition: "NEAR_MINT",
    conditionScores: {
      centeringLR: "52/48",
      centeringTB: "50/50",
      corners: 9.5,
      edges: 9.5,
      surface: 9.5,
      estimatedGrade: "PSA 9.5 Candidate (Mint+)",
      gradeNumber: 9.5,
      conditionSummary: "Very sharp front centering, clean perimeter with no silvering. High potential for PSA 10."
    },
    prices: {
      rawMarket: 285.50,
      rawNearMint: 285.50,
      rawLightlyPlayed: 240.00,
      psa10: 890.00,
      psa9: 340.00,
      psa8: 270.00,
      bgs10: 1650.00,
      cgc10: 780.00,
      boughtPrice: 240.00
    },
    pullScore: 98,
    estimatedOdds: "1 in 288 packs (~8 Booster Boxes)",
    pokedexEntry: "When it smashes its foes with its immense electric charge, it radiates blinding golden lightning.",
    attacks: [
      { name: "Topaz Bolt", damage: "300", text: "Discard 3 Energy from this Pokémon." }
    ],
    tags: ["Surging Sparks", "Raw Mint", "Grade Candidate"],
    forTrade: true,
    isGrail: false,
    dateAdded: "2024-11-12",
    notes: "Pulled from Surging Sparks prerelease kit!"
  },
  {
    id: "v-card-3",
    name: "Mew ex (Bubble Mew)",
    set: "Paldean Fates",
    setId: "sv4pt5",
    series: "Scarlet & Violet",
    number: "205/091",
    artist: "USGMEN",
    rarity: "Special Illustration Rare",
    releaseYear: 2024,
    image: "https://images.pokemontcg.io/sv4pt5/205_hires.png",
    cardType: "Psychic",
    hp: 180,
    variant: "SECRET_RARE",
    isSlab: false,
    condition: "NEAR_MINT",
    conditionScores: {
      centeringLR: "51/49",
      centeringTB: "52/48",
      corners: 9.5,
      edges: 9.0,
      surface: 10.0,
      estimatedGrade: "PSA 9.5 (Mint+)",
      gradeNumber: 9.5,
      conditionSummary: "Super clean surface and vivid holofoil sparkle. Micro dot on bottom-left back corner."
    },
    prices: {
      rawMarket: 110.00,
      rawNearMint: 110.00,
      rawLightlyPlayed: 92.00,
      psa10: 360.00,
      psa9: 135.00,
      psa8: 98.00,
      bgs10: 820.00,
      cgc10: 320.00,
      boughtPrice: 85.00
    },
    pullScore: 94,
    estimatedOdds: "1 in 140 packs",
    pokedexEntry: "Its DNA is said to contain the genetic codes of all Pokémon, so it can use all kinds of moves.",
    tags: ["Paldean Fates", "Cute", "For Trade"],
    forTrade: true,
    isGrail: false,
    dateAdded: "2024-03-01",
    notes: "Willing to trade towards Gengar VMAX or Alt Arts."
  },
  {
    id: "v-card-4",
    name: "Blastoise ex",
    set: "151",
    setId: "sv3pt5",
    series: "Scarlet & Violet",
    number: "202/165",
    artist: "Mitsuhiro Arita",
    rarity: "Special Illustration Rare",
    releaseYear: 2023,
    image: "https://images.pokemontcg.io/sv3pt5/202_hires.png",
    cardType: "Water",
    hp: 330,
    variant: "SECRET_RARE",
    isSlab: true,
    slabDetails: {
      company: "CGC",
      grade: 9.5,
      label: "MINT+ 9.5",
      certNumber: "1409248102",
      subgrades: {
        centering: 9.5,
        corners: 10,
        edges: 9.5,
        surface: 9.5
      }
    },
    condition: "MINT",
    conditionScores: {
      centeringLR: "51/49",
      centeringTB: "50/50",
      corners: 10,
      edges: 9.5,
      surface: 9.5,
      estimatedGrade: "CGC 9.5 (Mint+)",
      gradeNumber: 9.5,
      conditionSummary: "CGC Pristine subgrades, incredible water holo depth."
    },
    prices: {
      rawMarket: 68.00,
      rawNearMint: 68.00,
      rawLightlyPlayed: 56.00,
      psa10: 185.00,
      psa9: 78.00,
      psa8: 60.00,
      bgs10: 450.00,
      cgc10: 165.00,
      boughtPrice: 65.00
    },
    pullScore: 91,
    estimatedOdds: "1 in 180 packs",
    pokedexEntry: "The rocket cannons on its shell fire jets of water capable of punching holes through thick steel.",
    tags: ["151 Set", "Kanto Starter", "CGC Slab"],
    forTrade: false,
    isGrail: false,
    dateAdded: "2024-04-18"
  }
];
