import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

const COLORS = ["#4361ee", "#2ecc71", "#e17055", "#3498db", "#6c5ce7", "#fdcb6e", "#95a5a6", "#00cec9", "#e84393", "#fab1a0"];

function SummaryPie({ title, data }) {
  const chartData = Object.entries(data).map(([name, value]) => ({ name, value }));
  if (chartData.length === 0) return null;
  const total = chartData.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="summary-section summary-pie">
      <h3>{title} ({total})</h3>
      <div className="pie-layout">
        <div className="pie-chart-wrapper">
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={35}
                outerRadius={65}
                dataKey="value"
                paddingAngle={2}
              >
                {chartData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value, name) => [`${value} issues`, name]} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="pie-legend">
          {chartData.map((entry, i) => (
            <li key={entry.name} className="pie-legend-item">
              <span className="pie-legend-color" style={{ background: COLORS[i % COLORS.length] }} />
              <span className="pie-legend-label">{entry.name}</span>
              <span className="pie-legend-value">{entry.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default SummaryPie;
