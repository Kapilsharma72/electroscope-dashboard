export type FactorKey =
  | 'incumbency'
  | 'partyStrength'
  | 'pastWork'
  | 'personalBase'
  | 'religiousCasteBloc'
  | 'digitalSentiment';

export interface FactorScores {
  incumbency: number;          // 0–100
  partyStrength: number;
  pastWork: number;
  personalBase: number;
  religiousCasteBloc: number;
  digitalSentiment: number;
}

export interface Candidate {
  id: string;                  // uuid
  name: string;
  party: string;
  isIncumbent: boolean;
  scores: FactorScores;
}

export type Weights = Record<FactorKey, number>; // each 0–100, must sum to 100

export const DEFAULT_WEIGHTS: Weights = {
  incumbency: 15,
  partyStrength: 20,
  pastWork: 20,
  personalBase: 15,
  religiousCasteBloc: 15,
  digitalSentiment: 15,
};

export type TurnoutScenario = 'low' | 'base' | 'high';

export interface CompositeResult {
  candidateId: string;
  compositeScore: number;      // 0–100
}

export interface PowResult {
  candidateId: string;
  pow: Record<TurnoutScenario, number>; // 0–100, all scenarios sum to 100
  confidenceMargin?: number; // ± percentage
}

export interface AiReport {
  candidateId: string;
  sentimentScore: number;
  topIssues: string[];
  strategicRecommendations: string[];
  narrativeReport: string;
}

export interface StrategyReport {
  frontrunner: string;
  winnerAnalysis: string;
  strategicGaps: Array<{
    candidate: string;
    strength: string;
    vulnerability: string;
    recommendation: string;
  }>;
  sentimentScores: Array<{
    candidate: string;
    positive: number;
    neutral: number;
    negative: number;
    topIssue: string;
  }>;
  swingVoterInsight: string;
  turnoutWarning: string;
}
