import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Deal, DealListResponse } from '../api/client';
import DealForm from '../components/DealForm';

const STATUS_COLORS: Record<string, string> = {
  lead: 'bg-gray-100 text-gray-700',
  eerste_contact: 'bg-blue-100 text-blue-700',
  gesprek_gehad: 'bg-yellow-100 text-yellow-700',
  voorstel_verstuurd: 'bg-orange-100 text-orange-700',
  gewonnen: 'bg-green-100 text-green-700',
  verloren: 'bg-red-100 text-red-700',
};

const STATUS_LABELS: Record<string, string> = {
  lead: 'Lead',
  eerste_contact: 'Eerste contact',
  gesprek_gehad: 'Gesprek gehad',
  voorstel_verstuurd: 'Voorstel verstuurd',
  gewonnen: 'Gewonnen',
  verloren: 'Verloren',
};

export default function DealList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<DealListResponse | null>(null);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [regionFilter, setRegionFilter] = useState(searchParams.get('region') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sort_by') || 'created_at');
  const [sortOrder, setSortOrder] = useState(searchParams.get('sort_order') || 'desc');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [showForm, setShowForm] = useState(false);
  const [regions, setRegions] = useState<string[]>([]);

  const loadDeals = useCallback(async () => {
    const params: Record<string, string> = {
      page: String(page),
      per_page: '25',
      sort_by: sortBy,
      sort_order: sortOrder,
    };
    if (search) params.search = search;
    if (statusFilter) params.status = statusFilter;
    if (regionFilter) params.region = regionFilter;

    const result = await api.deals.list(params);
    setData(result);

    if (regions.length === 0) {
      const allDeals = await api.deals.list({ per_page: '1000' });
      const uniqueRegions = [...new Set(allDeals.deals.map(d => d.region).filter(Boolean))] as string[];
      setRegions(uniqueRegions.sort());
    }
  }, [search, statusFilter, regionFilter, sortBy, sortOrder, page]);

  useEffect(() => {
    const timer = setTimeout(loadDeals, 300);
    return () => clearTimeout(timer);
  }, [loadDeals]);

  useEffect(() => {
    const params: Record<string, string> = {};
    if (search) params.search = search;
    if (statusFilter) params.status = statusFilter;
    if (regionFilter) params.region = regionFilter;
    if (sortBy !== 'created_at') params.sort_by = sortBy;
    if (sortOrder !== 'desc') params.sort_order = sortOrder;
    if (page > 1) params.page = String(page);
    setSearchParams(params, { replace: true });
  }, [search, statusFilter, regionFilter, sortBy, sortOrder, page]);

  const handleSort = (col: string) => {
    if (sortBy === col) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(col);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const sortIndicator = (col: string) => {
    if (sortBy !== col) return '';
    return sortOrder === 'asc' ? ' ^' : ' v';
  };

  const isOverdue = (d: Deal) => {
    if (!d.follow_up_date) return false;
    return new Date(d.follow_up_date) < new Date(new Date().toDateString());
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <input
          type="text"
          placeholder="Zoeken..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded px-3 py-1.5 text-sm w-64"
        />
        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded px-3 py-1.5 text-sm"
        >
          <option value="">Alle statussen</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <select
          value={regionFilter}
          onChange={e => { setRegionFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded px-3 py-1.5 text-sm"
        >
          <option value="">Alle regio's</option>
          {regions.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <div className="flex-1" />
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm font-medium hover:bg-blue-700"
        >
          + Nieuwe deal
        </button>
      </div>

      {showForm && (
        <DealForm
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); loadDeals(); }}
        />
      )}

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {[
                { key: 'company', label: 'Bedrijf' },
                { key: 'contact_name', label: 'Contact' },
                { key: 'region', label: 'Regio' },
                { key: 'status', label: 'Status' },
                { key: 'priority', label: 'Prio' },
                { key: 'follow_up_date', label: 'Follow-up' },
              ].map(col => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key)}
                  className="text-left px-4 py-2 text-gray-600 font-medium cursor-pointer hover:text-gray-900 select-none"
                >
                  {col.label}{sortIndicator(col.key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data?.deals.map(deal => (
              <tr key={deal.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-2">
                  <Link to={`/deals/${deal.id}`} className="text-blue-600 hover:underline font-medium">
                    {deal.company}
                  </Link>
                </td>
                <td className="px-4 py-2 text-gray-600">{deal.contact_name || '-'}</td>
                <td className="px-4 py-2 text-gray-600">{deal.region || '-'}</td>
                <td className="px-4 py-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[deal.status] || ''}`}>
                    {STATUS_LABELS[deal.status] || deal.status}
                  </span>
                </td>
                <td className="px-4 py-2 text-gray-600">{deal.priority}</td>
                <td className={`px-4 py-2 ${isOverdue(deal) ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                  {deal.follow_up_date || '-'}
                  {isOverdue(deal) && ' !'}
                </td>
              </tr>
            ))}
            {data?.deals.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Geen deals gevonden</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {data && data.pages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>{data.total} deals totaal</span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="px-3 py-1 border rounded disabled:opacity-40"
            >
              Vorige
            </button>
            <span className="px-3 py-1">Pagina {page} van {data.pages}</span>
            <button
              disabled={page >= data.pages}
              onClick={() => setPage(page + 1)}
              className="px-3 py-1 border rounded disabled:opacity-40"
            >
              Volgende
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
