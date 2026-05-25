import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { DashboardData, FollowUp } from '../api/client';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const STATUS_LABELS: Record<string, string> = {
  lead: 'Leads',
  eerste_contact: 'Eerste contact',
  gesprek_gehad: 'In gesprek',
  voorstel_verstuurd: 'Voorstel verstuurd',
  gewonnen: 'Gewonnen',
  verloren: 'Verloren',
};

const PIE_COLORS = ['#22c55e', '#ef4444'];

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);

  useEffect(() => {
    api.dashboard.get().then(setData);
    api.dashboard.followUps().then(setFollowUps);
  }, []);

  if (!data) return <div className="text-gray-500">Laden...</div>;

  const activeStatuses = ['lead', 'eerste_contact', 'gesprek_gehad', 'voorstel_verstuurd'];
  const statCards = activeStatuses.map(s => ({
    label: STATUS_LABELS[s] || s,
    count: data.pipeline_counts[s] || 0,
  }));
  statCards.push({ label: 'Pipeline waarde', count: data.pipeline_value as unknown as number });

  const regionData = Object.entries(data.deals_by_region).map(([name, value]) => ({ name, value }));
  const wonLostData = [
    { name: 'Gewonnen', value: data.won_this_month },
    { name: 'Verloren', value: data.lost_this_month },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {statCards.map((card, i) => (
          <div key={i} className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="text-sm text-gray-500">{card.label}</div>
            <div className="text-2xl font-bold text-gray-900">
              {i === statCards.length - 1 ? `€${Number(card.count).toLocaleString('nl-NL')}` : card.count}
            </div>
          </div>
        ))}
      </div>

      {followUps.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Vandaag opvolgen</h2>
          <div className="space-y-2">
            {followUps.map(fu => (
              <Link
                key={fu.id}
                to={`/deals/${fu.id}`}
                className={`block p-2 rounded ${fu.is_overdue ? 'bg-red-50 border border-red-200' : 'bg-yellow-50 border border-yellow-200'}`}
              >
                <span className="font-medium">{fu.company}</span>
                {fu.contact_name && <span className="text-gray-500 ml-2">{fu.contact_name}</span>}
                <span className={`ml-2 text-sm ${fu.is_overdue ? 'text-red-600 font-medium' : 'text-yellow-700'}`}>
                  {fu.follow_up_date}
                  {fu.is_overdue && ' (overdue)'}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {regionData.length > 0 && (
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Deals per regio</h2>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={regionData}>
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {wonLostData.length > 0 && (
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Deze maand</h2>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={wonLostData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {wonLostData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
