import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Deal, Activity } from '../api/client';

const STATUS_OPTIONS = [
  { value: 'lead', label: 'Lead' },
  { value: 'eerste_contact', label: 'Eerste contact' },
  { value: 'gesprek_gehad', label: 'Gesprek gehad' },
  { value: 'voorstel_verstuurd', label: 'Voorstel verstuurd' },
  { value: 'gewonnen', label: 'Gewonnen' },
  { value: 'verloren', label: 'Verloren' },
];

const ACTIVITY_TYPES = [
  { value: 'call', label: 'Telefoongesprek' },
  { value: 'email', label: 'E-mail' },
  { value: 'linkedin_dm', label: 'LinkedIn DM' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'note', label: 'Notitie' },
  { value: 'proposal', label: 'Voorstel' },
  { value: 'follow_up', label: 'Follow-up' },
];

const ACTIVITY_ICONS: Record<string, string> = {
  call: 'tel',
  email: 'mail',
  linkedin_dm: 'in',
  meeting: 'mtg',
  note: 'note',
  proposal: 'doc',
  follow_up: 'fu',
};

export default function DealDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [deal, setDeal] = useState<Deal | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<Deal>>({});
  const [newActivity, setNewActivity] = useState({ type: 'note', subject: '', content: '' });
  const [expandedActivity, setExpandedActivity] = useState<number | null>(null);

  const loadDeal = async () => {
    if (!id) return;
    const d = await api.deals.get(Number(id));
    setDeal(d);
    setForm(d);
    const acts = await api.activities.list(Number(id));
    setActivities(acts);
  };

  useEffect(() => { loadDeal(); }, [id]);

  const handleSave = async () => {
    if (!id) return;
    await api.deals.update(Number(id), form);
    setEditing(false);
    loadDeal();
  };

  const handleDelete = async () => {
    if (!id || !confirm('Deal verwijderen?')) return;
    await api.deals.delete(Number(id));
    navigate('/deals');
  };

  const handleStatusChange = async (status: string) => {
    if (!id) return;
    await api.deals.update(Number(id), { status });
    loadDeal();
  };

  const handlePriorityChange = async (priority: number) => {
    if (!id) return;
    await api.deals.update(Number(id), { priority });
    loadDeal();
  };

  const handleAddActivity = async () => {
    if (!id || !newActivity.type) return;
    await api.activities.create(Number(id), {
      type: newActivity.type,
      subject: newActivity.subject || undefined,
      content: newActivity.content || undefined,
    });
    setNewActivity({ type: 'note', subject: '', content: '' });
    loadDeal();
  };

  const handleDeleteActivity = async (actId: number) => {
    if (!confirm('Activiteit verwijderen?')) return;
    await api.activities.delete(actId);
    loadDeal();
  };

  if (!deal) return <div className="text-gray-500">Laden...</div>;

  return (
    <div className="space-y-6">
      <Link to="/deals" className="text-blue-600 hover:underline text-sm">&larr; Terug naar overzicht</Link>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{deal.company}</h2>
            <p className="text-gray-500 text-sm">
              {[deal.location, deal.sector, deal.company_size].filter(Boolean).join(' | ')}
            </p>
            {deal.website && (
              <a href={deal.website.startsWith('http') ? deal.website : `https://${deal.website}`}
                target="_blank" rel="noopener noreferrer"
                className="text-blue-600 hover:underline text-sm">{deal.website}</a>
            )}
          </div>
          <div className="flex gap-3 items-center">
            <select
              value={deal.status}
              onChange={e => handleStatusChange(e.target.value)}
              className="border border-gray-300 rounded px-3 py-1.5 text-sm"
            >
              {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select
              value={deal.priority}
              onChange={e => handlePriorityChange(Number(e.target.value))}
              className="border border-gray-300 rounded px-3 py-1.5 text-sm"
            >
              {[1, 2, 3, 4, 5].map(p => <option key={p} value={p}>Prio {p}</option>)}
            </select>
          </div>
        </div>

        {!editing ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">Contact</h3>
              <div className="space-y-1 text-sm">
                <div><span className="text-gray-500">Naam:</span> {deal.contact_name || '-'}</div>
                <div><span className="text-gray-500">Functie:</span> {deal.contact_function || '-'}</div>
                <div><span className="text-gray-500">Email:</span> {deal.contact_email || '-'}</div>
                <div><span className="text-gray-500">Telefoon:</span> {deal.contact_phone || '-'}</div>
                {deal.other_contacts && <div><span className="text-gray-500">Overig:</span> {deal.other_contacts}</div>}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">Acquisitie</h3>
              <div className="space-y-1 text-sm">
                <div><span className="text-gray-500">AI-kans:</span> {deal.ai_opportunity || '-'}</div>
                <div><span className="text-gray-500">Vacature-signaal:</span> {deal.vacancy_signal || '-'}</div>
                <div><span className="text-gray-500">Verwachte omzet:</span> {deal.expected_revenue ? `€${Number(deal.expected_revenue).toLocaleString('nl-NL')}` : '-'}</div>
                <div><span className="text-gray-500">Kans:</span> {deal.probability != null ? `${deal.probability}%` : '-'}</div>
                <div><span className="text-gray-500">Follow-up:</span> {deal.follow_up_date || '-'}</div>
              </div>
            </div>
            {deal.notes && (
              <div className="md:col-span-2">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">Notities</h3>
                <p className="text-sm whitespace-pre-wrap">{deal.notes}</p>
              </div>
            )}
            <div className="md:col-span-2 flex gap-2">
              <button onClick={() => setEditing(true)} className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm hover:bg-blue-700">Bewerken</button>
              <button onClick={handleDelete} className="bg-red-50 text-red-600 px-4 py-1.5 rounded text-sm hover:bg-red-100">Verwijderen</button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { key: 'company', label: 'Bedrijf' },
              { key: 'location', label: 'Locatie' },
              { key: 'region', label: 'Regio' },
              { key: 'sector', label: 'Sector' },
              { key: 'company_size', label: 'Omvang' },
              { key: 'website', label: 'Website' },
              { key: 'contact_name', label: 'Contactpersoon' },
              { key: 'contact_function', label: 'Functie' },
              { key: 'contact_email', label: 'Email' },
              { key: 'contact_phone', label: 'Telefoon' },
              { key: 'expected_revenue', label: 'Verwachte omzet' },
              { key: 'probability', label: 'Kans (%)' },
              { key: 'follow_up_date', label: 'Follow-up datum' },
              { key: 'source', label: 'Bron' },
            ].map(field => (
              <div key={field.key}>
                <label className="text-xs text-gray-500">{field.label}</label>
                <input
                  type={field.key === 'follow_up_date' ? 'date' : field.key === 'expected_revenue' || field.key === 'probability' ? 'number' : 'text'}
                  value={(form as Record<string, unknown>)[field.key] as string ?? ''}
                  onChange={e => setForm({ ...form, [field.key]: e.target.value || null })}
                  className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
                />
              </div>
            ))}
            <div className="md:col-span-2">
              <label className="text-xs text-gray-500">AI-kans</label>
              <textarea
                value={form.ai_opportunity ?? ''}
                onChange={e => setForm({ ...form, ai_opportunity: e.target.value || null })}
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
                rows={2}
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs text-gray-500">Notities</label>
              <textarea
                value={form.notes ?? ''}
                onChange={e => setForm({ ...form, notes: e.target.value || null })}
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
                rows={3}
              />
            </div>
            <div className="md:col-span-2 flex gap-2">
              <button onClick={handleSave} className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm hover:bg-blue-700">Opslaan</button>
              <button onClick={() => { setEditing(false); setForm(deal); }} className="bg-gray-100 text-gray-700 px-4 py-1.5 rounded text-sm">Annuleren</button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Activiteiten</h3>

        <div className="border border-gray-200 rounded p-4 mb-4 space-y-3">
          <div className="flex gap-3">
            <select
              value={newActivity.type}
              onChange={e => setNewActivity({ ...newActivity, type: e.target.value })}
              className="border border-gray-300 rounded px-3 py-1.5 text-sm"
            >
              {ACTIVITY_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <input
              type="text"
              placeholder="Onderwerp"
              value={newActivity.subject}
              onChange={e => setNewActivity({ ...newActivity, subject: e.target.value })}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm"
            />
          </div>
          <textarea
            placeholder="Beschrijving..."
            value={newActivity.content}
            onChange={e => setNewActivity({ ...newActivity, content: e.target.value })}
            className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
            rows={2}
          />
          <button onClick={handleAddActivity} className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm hover:bg-blue-700">
            Toevoegen
          </button>
        </div>

        <div className="space-y-3">
          {activities.map(act => (
            <div key={act.id} className="border-l-2 border-gray-200 pl-4 py-1">
              <div className="flex items-center gap-2 text-sm">
                <span className="bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded text-xs font-mono">
                  {ACTIVITY_ICONS[act.type] || act.type}
                </span>
                <span className="text-gray-400">{new Date(act.date).toLocaleDateString('nl-NL')}</span>
                {act.subject && <span className="font-medium text-gray-700">{act.subject}</span>}
                <button
                  onClick={() => handleDeleteActivity(act.id)}
                  className="ml-auto text-gray-400 hover:text-red-500 text-xs"
                >
                  x
                </button>
              </div>
              {act.content && (
                <div className="mt-1">
                  {act.content.length > 150 && expandedActivity !== act.id ? (
                    <>
                      <p className="text-sm text-gray-600">{act.content.slice(0, 150)}...</p>
                      <button onClick={() => setExpandedActivity(act.id)} className="text-blue-600 text-xs hover:underline">
                        Toon meer
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-gray-600 whitespace-pre-wrap">{act.content}</p>
                      {act.content.length > 150 && (
                        <button onClick={() => setExpandedActivity(null)} className="text-blue-600 text-xs hover:underline">
                          Toon minder
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
          {activities.length === 0 && (
            <p className="text-gray-400 text-sm">Nog geen activiteiten</p>
          )}
        </div>
      </div>
    </div>
  );
}
