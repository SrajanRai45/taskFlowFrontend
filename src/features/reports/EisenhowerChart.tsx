import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { EisenhowerTag, StudentReport } from '../../types/domain';
import { EISENHOWER_QUADRANTS } from '../tasks/constants';

interface EisenhowerChartProps {
  breakdown: Partial<Record<EisenhowerTag, number>>;
  reports: StudentReport[];
}

const tooltipStyle = {
  backgroundColor: '#171512',
  borderColor: '#3A352E',
  borderRadius: '0.75rem',
  color: '#FCFBF8',
  fontSize: '12px',
} as const;

export function EisenhowerChart({ breakdown, reports }: EisenhowerChartProps) {
  const quadrantData = EISENHOWER_QUADRANTS.map((q) => ({
    tag: q.tag,
    name: q.title,
    value: breakdown[q.tag] ?? 0,
    color: q.chartColor,
  }));

  const trendData = [...reports]
    .sort((a, b) => a.period_start.localeCompare(b.period_start))
    .map((report) => ({
      period: `${report.period_start}`,
      focusMinutes: Math.round(report.total_focus_seconds / 60),
      tasksCompleted: report.tasks_completed,
    }));

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] p-5 shadow-editorial">
        <div className="flex items-center justify-between border-b border-[#EAE3D5] pb-3">
          <div>
            <h3 className="font-editorial text-xl text-[#171512]">Eisenhower Breakdown</h3>
            <p className="mt-0.5 text-xs text-[#7A7265]">
              Distribution across priority quadrants
            </p>
          </div>
        </div>

        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={quadrantData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6DFD3" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#7A7265"
                tick={{ fill: '#5C564C', fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: '#DFD7C8' }}
              />
              <YAxis
                stroke="#7A7265"
                tick={{ fill: '#5C564C', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                fontSize={12}
                allowDecimals={false}
              />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(23, 21, 18, 0.04)' }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {quadrantData.map((entry) => (
                  <Cell key={entry.tag} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-[#DFD7C8] bg-[#FCFAF5] p-5 shadow-editorial">
        <div className="flex items-center justify-between border-b border-[#EAE3D5] pb-3">
          <div>
            <h3 className="font-editorial text-xl text-[#171512]">Focus Duration Trend</h3>
            <p className="mt-0.5 text-xs text-[#7A7265]">Minutes focused per reporting period</p>
          </div>
        </div>

        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trendData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6DFD3" vertical={false} />
              <XAxis
                dataKey="period"
                stroke="#7A7265"
                tick={{ fill: '#5C564C', fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: '#DFD7C8' }}
              />
              <YAxis
                stroke="#7A7265"
                tick={{ fill: '#5C564C', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                fontSize={12}
                allowDecimals={false}
              />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(23, 21, 18, 0.04)' }} />
              <Bar dataKey="focusMinutes" name="Focus (min)" fill="#C84B31" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
