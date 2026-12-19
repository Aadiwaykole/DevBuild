import { AlertTriangle, Lightbulb, XCircle } from "lucide-react";

interface RepositoryHealthProps {
  health: {
    score: number;
    issues: string[];
    warnings: string[];
    suggestions: string[];
  };
}

function scoreStatus(score: number) {
  if (score >= 80) return { label: "Healthy", color: "#0aac23" };
  if (score >= 60) return { label: "Fair", color: "#fbb315" };
  if (score >= 40) return { label: "Needs work", color: "#f18a59" };
  return { label: "Poor", color: "#dc3c3d" };
}

export default function RepositoryHealth({ health }: RepositoryHealthProps) {
  const status = scoreStatus(health.score);
  const radius = 34;
  const circumference = 2 * Math.PI * radius;

  const groups = [
    { title: "Issues", items: health.issues, icon: XCircle, color: "#dc3c3d" },
    { title: "Warnings", items: health.warnings, icon: AlertTriangle, color: "#fbb315" },
    { title: "Suggestions", items: health.suggestions, icon: Lightbulb, color: "#338ced" },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="flex flex-col gap-6 sm:flex-row">
      <div className="flex shrink-0 flex-col items-center">
        <svg width={88} height={88} viewBox="0 0 88 88" role="img" aria-label={`Health score ${health.score} of 100`}>
          <circle cx={44} cy={44} r={radius} fill="none" stroke="#303030" strokeWidth={7} />
          <circle
            cx={44}
            cy={44}
            r={radius}
            fill="none"
            stroke={status.color}
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - health.score / 100)}
            transform="rotate(-90 44 44)"
          />
          <text x={44} y={50} textAnchor="middle" fontSize={20} fontWeight={600} fill="#efefef">
            {health.score}
          </text>
        </svg>
        <span className="mt-1 text-xs text-zinc-400">{status.label}</span>
      </div>

      <div className="flex-1 space-y-4">
        {groups.length === 0 && <p className="text-sm text-zinc-400">No problems found.</p>}
        {groups.map(({ title, items, icon: Icon, color }) => (
          <div key={title}>
            <p className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
              <Icon size={14} style={{ color }} /> {title}
            </p>
            <ul className="mt-1.5 space-y-1">
              {items.map((item, i) => (
                <li key={i} className="text-sm text-zinc-400">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
