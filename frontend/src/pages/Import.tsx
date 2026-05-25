import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { ImportPreview, ImportResult } from '../api/client';

const CRM_FIELDS = [
  { value: '', label: '-- Overslaan --' },
  { value: 'company', label: 'Bedrijf' },
  { value: 'location', label: 'Locatie' },
  { value: 'region', label: 'Regio' },
  { value: 'sector', label: 'Sector' },
  { value: 'sector_detail', label: 'Sector detail' },
  { value: 'company_size', label: 'Omvang' },
  { value: 'website', label: 'Website' },
  { value: 'contact_name', label: 'Contactpersoon' },
  { value: 'contact_function', label: 'Functie' },
  { value: 'contact_email', label: 'Email' },
  { value: 'contact_phone', label: 'Telefoon' },
  { value: 'other_contacts', label: 'Overige contacten' },
  { value: 'ai_opportunity', label: 'AI-kans' },
  { value: 'vacancy_signal', label: 'Vacature-signaal' },
  { value: 'pitch_line', label: 'Pitch' },
  { value: 'status', label: 'Status' },
  { value: 'priority', label: 'Prioriteit' },
  { value: 'source', label: 'Bron' },
  { value: 'notes', label: 'Notities' },
];

const AUTO_MAP: Record<string, string> = {
  bedrijf: 'company', plaats: 'location', locatie: 'location', regio: 'region',
  hoofdsector: 'sector', sector: 'sector', 'sector detail': 'sector_detail',
  omvang: 'company_size', '~fte': 'company_size', website: 'website',
  'decision maker': 'contact_name', contactpersoon: 'contact_name',
  functie: 'contact_function', 'functie contact': 'contact_function',
  'e-mail': 'contact_email', 'e-mail (geschat)': 'contact_email', 'geschat email contact': 'contact_email',
  telefoon: 'contact_phone', 'overige contacten': 'other_contacts',
  'case-match': 'ai_opportunity', 'ai-kans': 'ai_opportunity',
  vacature: 'vacancy_signal', 'openstaande vacature': 'vacancy_signal',
  'pitch-zin (cold call)': 'pitch_line', status: 'status',
  prio: 'priority', notities: 'notes', bron: 'source',
};

export default function Import() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ImportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = async (f: File) => {
    setFile(f);
    setResult(null);
    setLoading(true);
    try {
      const prev = await api.import.preview(f);
      setPreview(prev);

      const autoMapping: Record<string, string> = {};
      for (const col of prev.columns) {
        const key = col.toLowerCase().trim();
        if (AUTO_MAP[key]) {
          autoMapping[col] = AUTO_MAP[key];
        }
      }
      setMapping(autoMapping);
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const handleImport = async () => {
    if (!file) return;
    const activeMapping = Object.fromEntries(
      Object.entries(mapping).filter(([, v]) => v !== '')
    );
    if (!Object.values(activeMapping).includes('company')) {
      alert('Je moet minimaal de kolom "Bedrijf" mappen');
      return;
    }
    setLoading(true);
    try {
      const res = await api.import.execute(file, activeMapping);
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-gray-900">Excel/CSV Importeren</h2>

      {!preview && (
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-12 text-center ${dragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-300'}`}
        >
          <p className="text-gray-500 mb-4">Sleep een .xlsx of .csv bestand hierheen</p>
          <button
            onClick={() => fileRef.current?.click()}
            className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700"
          >
            Bestand kiezen
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.csv"
            className="hidden"
            onChange={e => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </div>
      )}

      {loading && <div className="text-gray-500">Bezig...</div>}

      {preview && !result && (
        <>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h3 className="font-semibold text-gray-900 mb-3">
              Kolom-mapping ({preview.total_rows} rijen gevonden)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {preview.columns.map(col => (
                <div key={col} className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 w-48 truncate" title={col}>{col}</span>
                  <span className="text-gray-400">&#8594;</span>
                  <select
                    value={mapping[col] || ''}
                    onChange={e => setMapping({ ...mapping, [col]: e.target.value })}
                    className="flex-1 border border-gray-300 rounded px-2 py-1 text-sm"
                  >
                    {CRM_FIELDS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4 overflow-x-auto">
            <h3 className="font-semibold text-gray-900 mb-3">Preview (eerste {preview.preview_rows.length} rijen)</h3>
            <table className="text-sm w-full">
              <thead>
                <tr className="border-b">
                  {preview.columns.filter(c => mapping[c]).map(col => (
                    <th key={col} className="text-left px-2 py-1 text-gray-500">{mapping[col]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.preview_rows.map((row, i) => (
                  <tr key={i} className="border-b border-gray-100">
                    {preview.columns.filter(c => mapping[c]).map(col => (
                      <td key={col} className="px-2 py-1 text-gray-700 max-w-48 truncate">{row[col] || '-'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex gap-3">
            <button onClick={handleImport} disabled={loading} className="bg-blue-600 text-white px-6 py-2 rounded font-medium hover:bg-blue-700 disabled:opacity-50">
              Importeer {preview.total_rows} deals
            </button>
            <button onClick={() => { setPreview(null); setFile(null); setMapping({}); }} className="bg-gray-100 text-gray-700 px-4 py-2 rounded">
              Annuleren
            </button>
          </div>
        </>
      )}

      {result && (
        <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-3">
          <h3 className="font-semibold text-gray-900">Import resultaat</h3>
          <div className="flex gap-6 text-sm">
            <div><span className="text-green-600 font-bold text-lg">{result.imported}</span> geimporteerd</div>
            <div><span className="text-yellow-600 font-bold text-lg">{result.skipped}</span> overgeslagen</div>
            {result.errors.length > 0 && (
              <div><span className="text-red-600 font-bold text-lg">{result.errors.length}</span> fouten</div>
            )}
          </div>
          {result.errors.length > 0 && (
            <ul className="text-sm text-red-600 space-y-1">
              {result.errors.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          )}
          <div className="flex gap-3">
            <button onClick={() => navigate('/deals')} className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700">
              Bekijk deals
            </button>
            <button onClick={() => { setPreview(null); setFile(null); setMapping({}); setResult(null); }} className="bg-gray-100 text-gray-700 px-4 py-2 rounded text-sm">
              Nog een bestand importeren
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
