import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { Candidate } from '../types/candidate';

interface RadarChartViewProps {
  candidates: Candidate[];
}

const CANDIDATE_COLORS = ['#3B82F6', '#F97316', '#10B981', '#8B5CF6'];

const AXES = [
  { key: 'incumbency', label: 'Incumbency' },
  { key: 'partyStrength', label: 'Party Strength' },
  { key: 'pastWork', label: 'Past Work' },
  { key: 'personalBase', label: 'Personal Base' },
  { key: 'religiousCasteBloc', label: 'Religious/Caste Bloc' },
  { key: 'digitalSentiment', label: 'Digital Sentiment' },
];

export default function RadarChartView({ candidates }: RadarChartViewProps) {
  const data = AXES.map(({ key, label }) => {
    const entry: Record<string, string | number> = { subject: label };
    candidates.forEach((c) => {
      entry[c.id] = c.scores[key as keyof typeof c.scores];
    });
    return entry;
  });

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
        Radar Chart — Factor Comparison
      </h2>
      {candidates.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400 text-sm">
          Add at least one candidate to view the radar chart.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={420}>
          <RadarChart data={data} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
            <PolarGrid stroke="#374151" />
            <PolarAngleAxis
              dataKey="subject"
              tick={{ fill: '#9CA3AF', fontSize: 12 }}
            />
            <PolarRadiusAxis
              angle={30}
              domain={[0, 100]}
              tick={false}
              axisLine={false}
            />
            {candidates.map((candidate, index) => (
              <Radar
                key={candidate.id}
                name={candidate.name}
                dataKey={candidate.id}
                stroke={CANDIDATE_COLORS[index % CANDIDATE_COLORS.length]}
                fill={CANDIDATE_COLORS[index % CANDIDATE_COLORS.length]}
                fillOpacity={0.15}
                strokeWidth={2}
              />
            ))}
            <Legend
              formatter={(value) => (
                <span className="text-gray-700 dark:text-gray-300 text-sm">{value}</span>
              )}
            />
          </RadarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
