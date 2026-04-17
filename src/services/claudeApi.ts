import type { Candidate, StrategyReport } from '../types/candidate';

const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined;
const HAS_API_KEY = !!API_KEY && API_KEY.length > 10 && API_KEY !== 'your_actual_api_key_here';

export type { StrategyReport };

export async function generateStrategyReport(
  candidates: Candidate[],
  constituency: string,
  compositeScores: number[],
  powScores: number[],
): Promise<StrategyReport> {
  if (HAS_API_KEY) {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': API_KEY!,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1500,
          messages: [
            {
              role: 'user',
              content: `You are a senior political analyst. Analyze this electoral data for ${constituency} and respond ONLY with a JSON object (no markdown, no backticks).

Candidates and scores:
${candidates.map((c, i) => `- ${c.name} (${c.party}): Composite=${compositeScores[i]?.toFixed(1)}, PoW=${powScores[i]?.toFixed(1)}%`).join('\n')}

Factor breakdown per candidate (Incumbency, PartyStrength, PastWork, PersonalBase, ReligiousCaste, DigitalSentiment):
${candidates.map((c) => `${c.name}: [${Object.values(c.scores).join(', ')}]`).join('\n')}

Return this exact JSON structure:
{
  "frontrunner": "candidate name",
  "winnerAnalysis": "2-3 sentence analysis of why the frontrunner is leading",
  "strategicGaps": [{"candidate": "name", "strength": "their biggest strength", "vulnerability": "their biggest weakness", "recommendation": "what they should do"}],
  "sentimentScores": [{"candidate": "name", "positive": 60, "neutral": 25, "negative": 15, "topIssue": "main issue"}],
  "swingVoterInsight": "1-2 sentences on swing voter dynamics in this constituency",
  "turnoutWarning": "1 sentence on what low vs high turnout means for this race"
}`,
            },
          ],
        }),
      });
      const data = await response.json() as { content?: Array<{ text?: string }> };
      const text = data.content?.[0]?.text ?? '';
      return JSON.parse(text.replace(/```json|```/g, '').trim()) as StrategyReport;
    } catch (err) {
      console.warn('Claude API failed, using mock data:', err);
      return generateMockReport(candidates, compositeScores, powScores, constituency);
    }
  }

  return generateMockReport(candidates, compositeScores, powScores, constituency);
}

function generateSmartRecommendation(
  candidateName: string,
  factorNames: string[],
  factorValues: number[],
  _compositeScore: number,
  isIncumbent: boolean,
  candidateRank: number,
): string {
  const minScore = Math.min(...factorValues);
  const maxScore = Math.max(...factorValues);
  const minFactor = factorNames[factorValues.indexOf(minScore)] ?? 'key factor';
  const maxFactor = factorNames[factorValues.indexOf(maxScore)] ?? 'key factor';
  const gap = maxScore - minScore;

  const rankMessages: Record<number, string> = {
    0: `As the frontrunner, ${candidateName} must play a defensive strategy — protect the lead by avoiding public controversies and focusing voter attention on their strong ${maxFactor} record rather than engaging challengers directly.`,
    1: `${candidateName} is in striking distance of the leader. To close the gap, they must aggressively convert their ${maxFactor} advantage into mobilized voter blocks while simultaneously running negative contrast messaging on the leader's weak points.`,
    2: `${candidateName}'s path to victory is narrow but exists through split-vote arithmetic. Focus entirely on consolidating the ${maxFactor} base — even 2–3% swing in their strongest segments flips the outcome in a multi-candidate field.`,
    3: `${candidateName} cannot win outright. Their strategic value is as a kingmaker — they should use their ${maxFactor} leverage to negotiate coalition terms or force a runoff scenario by maximizing voter turnout in their core bloc.`,
  };

  const vulnerabilityNote =
    minScore < 40
      ? ` Critical alert: ${minFactor} at ${minScore} is a severe liability that opposition will exploit in the final 72 hours of campaigning.`
      : minScore < 55
      ? ` Monitor ${minFactor} (${minScore}) — it's the most likely attack surface from rival campaigns.`
      : ` The candidate has no glaring weaknesses but must guard against complacency given the ${gap > 30 ? 'wide' : 'moderate'} gap between their best and weakest factors.`;

  const incumbentNote = isIncumbent
    ? ' As the incumbent, anti-incumbency sentiment is the invisible threat — proactive constituency engagement in the final month is non-negotiable.'
    : '';

  return (rankMessages[Math.min(candidateRank, 3)] ?? rankMessages[3]) + vulnerabilityNote + incumbentNote;
}

function generateMockReport(
  candidates: Candidate[],
  compositeScores: number[],
  powScores: number[],
  constituency: string,
): StrategyReport {
  const sorted = [...candidates]
    .map((c, i) => ({ ...c, score: compositeScores[i] ?? 0, pow: powScores[i] ?? 0 }))
    .sort((a, b) => b.score - a.score);

  const frontrunner = sorted[0];
  const challenger = sorted[1];

  const factorNames = [
    'Incumbency', 'Party Strength', 'Past Work',
    'Personal Base', 'Religious/Caste Bloc', 'Digital Sentiment',
  ];

  // Build rank lookup: sorted by composite score descending
  const rankMap = new Map<string, number>();
  [...candidates]
    .map((c, i) => ({ id: c.id, score: compositeScores[i] ?? 0 }))
    .sort((a, b) => b.score - a.score)
    .forEach((item, rank) => rankMap.set(item.id, rank));

  return {
    frontrunner: frontrunner?.name ?? 'Unknown',
    winnerAnalysis: `${frontrunner?.name} of ${frontrunner?.party} leads ${constituency} with a composite score of ${frontrunner?.score.toFixed(1)}, driven primarily by strong digital sentiment and party organization. ${challenger?.name} poses the closest challenge but trails by ${((frontrunner?.score ?? 0) - (challenger?.score ?? 0)).toFixed(1)} points, indicating a competitive but not uncertain race under current conditions.`,
    strategicGaps: candidates.map((c, i) => {
      const factorValues = Object.values(c.scores) as number[];
      const maxIdx = factorValues.indexOf(Math.max(...factorValues));
      const minIdx = factorValues.indexOf(Math.min(...factorValues));
      const rank = rankMap.get(c.id) ?? i;
      return {
        candidate: c.name,
        strength: `${factorNames[maxIdx]} (score: ${factorValues[maxIdx]})`,
        vulnerability: `${factorNames[minIdx]} (score: ${factorValues[minIdx]})`,
        recommendation: generateSmartRecommendation(
          c.name, factorNames, factorValues,
          compositeScores[i] ?? 50, c.isIncumbent, rank,
        ),
      };
    }),
    sentimentScores: candidates.map((c, i) => {
      const score = compositeScores[i] ?? 50;
      const positive = Math.min(80, Math.round(score * 0.7 + (i * 3)));
      const neutral = Math.round(20 + (i * 2));
      const negative = Math.max(5, 100 - positive - neutral);
      return {
        candidate: c.name,
        positive,
        neutral,
        negative,
        topIssue: ['Infrastructure development', 'Employment & economy', 'Law & order', 'Healthcare access'][i % 4],
      };
    }),
    swingVoterInsight: `Approximately 12–18% of ${constituency} voters remain undecided, concentrated among urban youth (18–35) and first-time voters. These voters prioritize past development work and digital engagement over traditional party loyalties.`,
    turnoutWarning: `High turnout (>70%) favors ${sorted[sorted.length - 1]?.name ?? 'challengers'} as energized opposition blocks emerge; low turnout consolidates the advantage of established party machinery.`,
  };
}
