import type { Candidate, Weights } from '../types/candidate';

export interface DemographicProfile {
  totalVoters: string;
  historicalTurnout: Record<number, number>;
  religiousBreakdown: Record<string, number>;
  casteBreakdown: Record<string, number>;
  urbanRural: { urban: number; rural: number };
  keyIssues: string[];
  incumbentAdvantage: string;
  swingVoterEstimate: number;
  weightRationale: string;
}

export interface ConstituencyData {
  candidates: Candidate[];
  recommendedWeights: Weights;
  weightRationale: string;
  demographics: DemographicProfile;
}

export const CONSTITUENCY_DATA: Record<string, ConstituencyData> = {
  'Varanasi': {
    candidates: [
      {
        id: '1a2b3c4d-0001-4000-a000-000000000001',
        name: 'Narendra Modi',
        party: 'BJP',
        isIncumbent: true,
        scores: { incumbency: 90, partyStrength: 88, pastWork: 75, personalBase: 92, religiousCasteBloc: 85, digitalSentiment: 80 },
      },
      {
        id: '1a2b3c4d-0001-4000-a000-000000000002',
        name: 'Ajay Rai',
        party: 'INC',
        isIncumbent: false,
        scores: { incumbency: 20, partyStrength: 38, pastWork: 45, personalBase: 42, religiousCasteBloc: 40, digitalSentiment: 35 },
      },
      {
        id: '1a2b3c4d-0001-4000-a000-000000000003',
        name: 'Sanjay Chaudhary',
        party: 'SP',
        isIncumbent: false,
        scores: { incumbency: 15, partyStrength: 52, pastWork: 48, personalBase: 55, religiousCasteBloc: 62, digitalSentiment: 40 },
      },
      {
        id: '1a2b3c4d-0001-4000-a000-000000000004',
        name: 'Athar Jamal Lari',
        party: 'BSP',
        isIncumbent: false,
        scores: { incumbency: 10, partyStrength: 30, pastWork: 35, personalBase: 38, religiousCasteBloc: 45, digitalSentiment: 22 },
      },
    ],
    recommendedWeights: {
      incumbency: 20,
      partyStrength: 20,
      pastWork: 15,
      personalBase: 20,
      religiousCasteBloc: 20,
      digitalSentiment: 5,
    },
    weightRationale: 'Religiously significant seat — incumbency, personal charisma, and religious identity dominate',
    demographics: {
      totalVoters: '19.6 lakh',
      historicalTurnout: { 2019: 60.5, 2024: 63.1 },
      religiousBreakdown: { Hindu: 78, Muslim: 20, Other: 2 },
      casteBreakdown: { OBC: 42, SC: 21, General: 28, ST: 2, Minority: 7 },
      urbanRural: { urban: 55, rural: 45 },
      keyIssues: ['Religious sentiment', 'Temple development', 'Ganga cleanliness', 'Tourism economy'],
      incumbentAdvantage: 'Very High — symbolic seat with strong personal loyalty to sitting MP',
      swingVoterEstimate: 9,
      weightRationale: 'Religious identity and personal charisma dominate — incumbency has outsized impact',
    },
  },

  'South Mumbai': {
    candidates: [
      {
        id: '1a2b3c4d-0002-4000-a000-000000000001',
        name: 'Yamini Jadhav',
        party: 'Shiv Sena',
        isIncumbent: true,
        scores: { incumbency: 72, partyStrength: 65, pastWork: 68, personalBase: 70, religiousCasteBloc: 60, digitalSentiment: 55 },
      },
      {
        id: '1a2b3c4d-0002-4000-a000-000000000002',
        name: 'Milind Deora',
        party: 'INC',
        isIncumbent: false,
        scores: { incumbency: 55, partyStrength: 50, pastWork: 62, personalBase: 65, religiousCasteBloc: 42, digitalSentiment: 70 },
      },
      {
        id: '1a2b3c4d-0002-4000-a000-000000000003',
        name: 'Mangal Prabhat Lodha',
        party: 'BJP',
        isIncumbent: false,
        scores: { incumbency: 30, partyStrength: 75, pastWork: 58, personalBase: 60, religiousCasteBloc: 50, digitalSentiment: 65 },
      },
      {
        id: '1a2b3c4d-0002-4000-a000-000000000004',
        name: 'Anil Desai',
        party: 'NCP',
        isIncumbent: false,
        scores: { incumbency: 25, partyStrength: 45, pastWork: 50, personalBase: 48, religiousCasteBloc: 38, digitalSentiment: 42 },
      },
    ],
    recommendedWeights: {
      incumbency: 15,
      partyStrength: 20,
      pastWork: 25,
      personalBase: 15,
      religiousCasteBloc: 10,
      digitalSentiment: 15,
    },
    weightRationale: 'Business-driven constituency — track record and development work carry highest weight',
    demographics: {
      totalVoters: '13.2 lakh',
      historicalTurnout: { 2019: 51.3, 2024: 53.8 },
      religiousBreakdown: { Hindu: 62, Muslim: 18, Jain: 8, Other: 12 },
      casteBreakdown: { General: 48, OBC: 22, SC: 12, Minority: 18 },
      urbanRural: { urban: 100, rural: 0 },
      keyIssues: ['Housing redevelopment', 'Business regulation', 'Coastal infrastructure', 'Air quality'],
      incumbentAdvantage: 'Moderate — business community evaluates candidates on deliverables, not loyalty',
      swingVoterEstimate: 18,
      weightRationale: 'Business-driven seat: past work record and development credentials trump caste arithmetic',
    },
  },

  'Bengaluru South': {
    candidates: [
      {
        id: '1a2b3c4d-0003-4000-a000-000000000001',
        name: 'Tejasvi Surya',
        party: 'BJP',
        isIncumbent: true,
        scores: { incumbency: 78, partyStrength: 80, pastWork: 65, personalBase: 72, religiousCasteBloc: 55, digitalSentiment: 85 },
      },
      {
        id: '1a2b3c4d-0003-4000-a000-000000000002',
        name: 'Sowmya Reddy',
        party: 'INC',
        isIncumbent: false,
        scores: { incumbency: 40, partyStrength: 55, pastWork: 60, personalBase: 58, religiousCasteBloc: 45, digitalSentiment: 62 },
      },
      {
        id: '1a2b3c4d-0003-4000-a000-000000000003',
        name: 'C.K. Nanjunda Swamy',
        party: 'JD(S)',
        isIncumbent: false,
        scores: { incumbency: 20, partyStrength: 48, pastWork: 52, personalBase: 50, religiousCasteBloc: 58, digitalSentiment: 35 },
      },
    ],
    recommendedWeights: {
      incumbency: 10,
      partyStrength: 25,
      pastWork: 20,
      personalBase: 15,
      religiousCasteBloc: 10,
      digitalSentiment: 20,
    },
    weightRationale: 'Urban tech-savvy constituency — party organization and digital presence outweigh caste dynamics',
    demographics: {
      totalVoters: '18.4 lakh',
      historicalTurnout: { 2019: 58.2, 2024: 61.4 },
      religiousBreakdown: { Hindu: 72, Muslim: 13, Christian: 9, Other: 6 },
      casteBreakdown: { OBC: 38, SC: 18, General: 32, ST: 4, Minority: 8 },
      urbanRural: { urban: 88, rural: 12 },
      keyIssues: ['Infrastructure', 'IT sector employment', 'Metro connectivity', 'Water supply'],
      incumbentAdvantage: 'Low — voters prioritise party over individual in this seat',
      swingVoterEstimate: 14,
      weightRationale: 'Urban tech constituency: digital presence and party machinery outweigh caste equations',
    },
  },
};

// Backward-compatible flat map for existing code
export const SAMPLE_CONSTITUENCIES: Record<string, Candidate[]> = Object.fromEntries(
  Object.entries(CONSTITUENCY_DATA).map(([k, v]) => [k, v.candidates]),
);
