import { useState } from 'react';
import { api } from '../api/client';

interface Props {
  onClose: () => void;
  onSaved: () => void;
}

export default function DealForm({ onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    company: '',
    location: '',
    region: '',
    sector: '',
    contact_name: '',
    contact_email: '',
    contact_phone: '',
    status: 'lead',
    priority: 3,
    notes: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company.trim()) return;
    await api.deals.create({
      ...form,
      location: form.location || null,
      region: form.region || null,
      sector: form.sector || null,
      contact_name: form.contact_name || null,
      contact_email: form.contact_email || null,
      contact_phone: form.contact_phone || null,
      notes: form.notes || null,
    } as Parameters<typeof api.deals.create>[0]);
    onSaved();
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-gray-900">Nieuwe deal</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">x</button>
      </div>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <input required placeholder="Bedrijfsnaam *" value={form.company}
          onChange={e => setForm({ ...form, company: e.target.value })}
          className="border border-gray-300 rounded px-3 py-1.5 text-sm" />
        <input placeholder="Locatie" value={form.location}
          onChange={e => setForm({ ...form, location: e.target.value })}
          className="border border-gray-300 rounded px-3 py-1.5 text-sm" />
        <input placeholder="Regio" value={form.region}
          onChange={e => setForm({ ...form, region: e.target.value })}
          className="border border-gray-300 rounded px-3 py-1.5 text-sm" />
        <input placeholder="Sector" value={form.sector}
          onChange={e => setForm({ ...form, sector: e.target.value })}
          className="border border-gray-300 rounded px-3 py-1.5 text-sm" />
        <input placeholder="Contactpersoon" value={form.contact_name}
          onChange={e => setForm({ ...form, contact_name: e.target.value })}
          className="border border-gray-300 rounded px-3 py-1.5 text-sm" />
        <input placeholder="Email" type="email" value={form.contact_email}
          onChange={e => setForm({ ...form, contact_email: e.target.value })}
          className="border border-gray-300 rounded px-3 py-1.5 text-sm" />
        <div className="md:col-span-3 flex gap-3">
          <button type="submit" className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm hover:bg-blue-700">
            Aanmaken
          </button>
          <button type="button" onClick={onClose} className="bg-gray-100 text-gray-700 px-4 py-1.5 rounded text-sm">
            Annuleren
          </button>
        </div>
      </form>
    </div>
  );
}
