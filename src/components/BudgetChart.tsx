import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Itinerary, CATEGORY_META } from "../schemas/itinerary";

interface BudgetChartProps {
  itinerary: Itinerary;
}

const COLORS = {
  food: "#E5633F",
  sight: "#14213D",
  activity: "#4A7C59",
  transport: "#8B7355",
  rest: "#9B7FA8",
};

export function BudgetChart({ itinerary }: BudgetChartProps) {
  // Aggregate costs by category across all stops
  const categoryTotals: Record<string, number> = {};
  for (const day of itinerary.days) {
    for (const stop of day.stops) {
      categoryTotals[stop.category] =
        (categoryTotals[stop.category] ?? 0) + stop.estimatedCost;
    }
  }

  const pieData = Object.entries(categoryTotals).map(([cat, value]) => ({
    name: CATEGORY_META[cat as keyof typeof CATEGORY_META]?.label ?? cat,
    value,
    category: cat,
  }));

  const barData = itinerary.days.map((day) => {
    const entry: Record<string, number | string> = { name: `Day ${day.day}` };
    for (const stop of day.stops) {
      entry[stop.category] = ((entry[stop.category] as number) ?? 0) + stop.estimatedCost;
    }
    return entry;
  });

  const totalSpend = Object.values(categoryTotals).reduce((a, b) => a + b, 0);

  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ name: string; value: number }> }) => {
    if (!active || !payload?.length) return null;
    return (
      <div
        className="rounded-xl p-3 text-sm"
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-md)",
          color: "var(--text-primary)",
        }}
      >
        {payload.map((p) => (
          <div key={p.name} className="flex justify-between gap-4">
            <span style={{ color: "var(--text-muted)" }}>{p.name}</span>
            <span className="font-semibold">₹{p.value.toLocaleString()}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="chart-container">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h3 className="font-display font-bold text-lg" style={{ color: "var(--text-primary)" }}>
            Budget Breakdown
          </h3>
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Live totals from your itinerary
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
            Total
          </div>
          <div className="text-xl font-bold font-display" style={{ color: "var(--sage)" }}>
            ₹{totalSpend.toLocaleString()}
          </div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>
            Est. ₹{itinerary.budgetEstimate.toLocaleString()} planned
          </div>
        </div>
      </div>

      {/* Pie chart */}
      <div className="mb-6">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={90}
              paddingAngle={3}
              dataKey="value"
            >
              {pieData.map((entry) => (
                <Cell
                  key={entry.category}
                  fill={COLORS[entry.category as keyof typeof COLORS] ?? "#888"}
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend
              formatter={(value) => (
                <span style={{ color: "var(--text-secondary)", fontSize: 12 }}>{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Bar chart — per day */}
      <h4 className="text-sm font-semibold mb-3" style={{ color: "var(--text-secondary)" }}>
        Per Day
      </h4>
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={barData} barSize={14} barGap={2}>
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: "var(--text-muted)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis hide />
          <Tooltip content={<CustomTooltip />} />
          {Object.keys(CATEGORY_META).map((cat) => (
            <Bar
              key={cat}
              dataKey={cat}
              name={CATEGORY_META[cat as keyof typeof CATEGORY_META].label}
              stackId="a"
              fill={COLORS[cat as keyof typeof COLORS]}
              radius={[0, 0, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
