export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export interface Card {
  id: string;
  suit: Suit;
  value: number; // 2 to 14 (Jack=11, Queen=12, King=13, Ace=14 Or 1)
  label: string; // '2', '3', ..., '10', 'J', 'Q', 'K', 'A'
  isGlowing: boolean;
}

export interface CardCharacter {
  id: string;
  name: string;
  codename: string;
  price: number;
  unlocked: boolean;
  color: string;
  avatarSymbol: string;
  abilityName: string;
  abilityDesc: string;
  abilityCooldown: number; // 1-3 turns or once per game
  speedMultiplier: number; // aesthetics speed of animations
}

export interface Player {
  id: string;
  name: string;
  isBot: boolean;
  avatarColor: string;
  characterId: string;
  hand: Card[];
  points: number; // Current hand value for scoring
  activeAbilityAvailable: boolean;
}

export interface MatchStats {
  winnerName: string;
  playerRank: number; // 1st, 2nd, 3rd, 4th
  playerScore: number;
  pointsEarned: number;
  roundsPlayed: number;
  meldedSetsNum: number;
  abilitiesUsed: number;
}

export interface SkillUpgrade {
  id: string;
  name: string;
  description: string;
  price: number;
  level: number;
  maxLevel: number;
  multiplier: number;
}

export interface GameSave {
  points: number;
  unlockedCharacterIds: string[];
  activeCharacterId: string;
}
