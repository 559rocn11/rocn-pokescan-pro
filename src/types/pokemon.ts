export type CardVariant = 'NORMAL' | 'HOLO' | 'REVERSE_HOLO' | 'SECRET_RARE' | 'MASTER_BALL' | 'FIRST_EDITION' | 'PROMO_STAMP';

export type GradingCompany = 'PSA' | 'BGS' | 'CGC' | 'SGC' | 'AGS';

export interface PokemonCard {
  id: string;
  name: string;
  set: string;
  setId?: string;
  series?: string;
  number: string;
  artist?: string;
  rarity: string;
  releaseYear: number;
  image: string;
  cardType?: string;
  hp?: number;
  variant: CardVariant;
  isSlab: boolean;
  slabDetails?: {
    company: GradingCompany;
    grade: number; // e.g. 10, 9.5, 9
    label: string; // e.g. "GEM MT 10", "PRISTINE 10"
    certNumber: string;
    subgrades?: {
      centering: number;
      corners: number;
      edges: number;
      surface: number;
    };
  };
  condition: 'MINT' | 'NEAR_MINT' | 'LIGHTLY_PLAYED' | 'MODERATELY_PLAYED' | 'HEAVILY_PLAYED' | 'DAMAGED';
  conditionScores?: {
    centeringLR: string;
    centeringTB: string;
    corners: number;
    edges: number;
    surface: number;
    estimatedGrade: string;
    gradeNumber: number;
    conditionSummary: string;
  };
  prices: {
    rawMarket: number;
    rawNearMint?: number;
    rawLightlyPlayed?: number;
    rawModeratelyPlayed?: number;
    psa10?: number;
    psa9?: number;
    psa8?: number;
    bgs10?: number;
    cgc10?: number;
    boughtPrice?: number;
  };
  pullScore: number;
  estimatedOdds?: string;
  pokedexEntry?: string;
  attacks?: Array<{ name: string; damage: string; text: string }>;
  tags?: string[];
  forTrade: boolean;
  isGrail?: boolean;
  dateAdded: string;
  notes?: string;
}

export interface UserProfile {
  id: string;
  username: string;
  handle: string;
  avatar: string;
  bio: string;
  level: number;
  badges: string[];
  wishlist: string[];
  totalScans: number;
  joinedDate: string;
}

export interface MarketTickerItem {
  name: string;
  set: string;
  price: number;
  change: string;
}
