// "Kegiatan": sesi dan kelas bersama penulis. Halaman publik dan pengelolaannya di panel admin.
import React, { useEffect, useState } from 'react';
import { ArrowUpRight, CalendarDays, Check, Edit3, MapPinned, Plus, Trash2, Users, X } from 'lucide-react';
import { deleteActivity, loadActivities, upsertActivity } from '../lib/backend.js';

const formatDate = (value) => value
  ? new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  : '';

// Only https links are opened, so a stored value can never run a script.
export const isRegistrationUrl = (value) => /^https:\/\/\S+$/i.test((value || '').trim());

function useActivities(notify) {
  const [items, setItems] = useState([]);
  const [state, setState] = useState('loading');
  useEffect(() => {
    let active = true;
    loadActivities()
      .then((rows) => { if (active) { setItems(rows); setState('ready'); } })
      .catch((error) => { if (active) { setState('error'); notify?.(error.message, 'error'); } });
    return () => { active = false; };
  }, []);
  return { items, setItems, state };
}

export function ActivitiesPage({ navigate }) {
  const { items, state } = useActivities();
  const entries = items.filter((item) => item.status === 'Terbit');
  return <div className="ideas-page activities-page">
    <section className="ideas-hero section-shell"><h1>Kegiatan<em>.</em></h1><p>Sesi dan kelas bersama para penulis Pustaka Alternatif Indonesia. Pilih sesi yang Anda minati dan daftar melalui formulir pendaftarannya.</p></section>
    <section className="ideas-list section-shell">
      {state === 'loading' ? <p className="activities-status">Memuat kegiatan…</p>
        : state === 'error' ? <p className="activities-status">Kegiatan belum dapat dimuat. Coba muat ulang halaman ini.</p>
          : entries.length ? <div className="activities-grid">{entries.map((item) => <article className="activity-card" key={item.id}>
            <div className="activity-card-meta">{item.eventDate && <span><CalendarDays size={14} /> {formatDate(item.eventDate)}{item.timeNote ? ` · ${item.timeNote}` : ''}</span>}{!item.eventDate && item.timeNote && <span><CalendarDays size={14} /> {item.timeNote}</span>}{item.location && <span><MapPinned size={14} /> {item.location}</span>}</div>
            <h2>{item.title}</h2>
            {item.speaker && <p className="activity-speaker"><Users size={14} /> Bersama {item.speaker}</p>}
            {item.description && <p className="activity-description">{item.description}</p>}
            {isRegistrationUrl(item.registrationUrl)
              ? <a className="button button-dark" href={item.registrationUrl.trim()} target="_blank" rel="noopener noreferrer">Daftar sekarang <ArrowUpRight size={16} /></a>
              : <span className="activity-soon">Pendaftaran segera dibuka</span>}
          </article>)}</div>
            : <div className="ideas-empty"><span className="eyebrow">Segera hadir</span><h2>Sesi berikutnya sedang disiapkan.</h2><p>Jadwal kelas dan sesi bersama penulis akan diumumkan di halaman ini.</p><button className="text-button" onClick={() => navigate('/katalog')}>Jelajahi katalog buku <ArrowUpRight size={15} /></button></div>}
    </section>
  </div>;
}

const emptyActivity = { title: '', speaker: '', description: '', eventDate: '', timeNote: '', location: '', registrationUrl: '', status: 'Draf' };

function ActivityModal({ initial, authors, onClose, onSave }) {
  const editing = Boolean(initial);
  const [form, setForm] = useState(() => initial ? { ...initial } : { ...emptyActivity });
  const [saving, setSaving] = useState(false);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try { if (await onSave(form)) onClose(); } finally { setSaving(false); }
  };
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="book-modal"><div className="modal-heading"><div><span className="eyebrow">Kegiatan / {editing ? 'Edit sesi' : 'Sesi baru'}</span><h2>{editing ? 'Edit' : 'Tambah'} <em>kegiatan.</em></h2><p>Sesi berstatus Terbit langsung tampil di halaman Kegiatan.</p></div><button className="close-button" type="button" aria-label="Tutup" onClick={onClose}><X size={19} /></button></div>
    <form onSubmit={submit}><div className="form-grid">
      <label className="form-field wide"><span>Judul sesi <b>*</b></span><input required maxLength="180" value={form.title} onChange={(event) => update('title', event.target.value)} placeholder="Contoh: Mendaras Polemik Kitab Suci" /></label>
      <label className="form-field wide"><span>Penulis / pembicara</span><input maxLength="140" list="activity-speakers" value={form.speaker} onChange={(event) => update('speaker', event.target.value)} placeholder="Nama penulis buku" /><datalist id="activity-speakers">{(authors || []).map((author) => <option key={author.id} value={author.name} />)}</datalist></label>
      <label className="form-field"><span>Tanggal</span><input type="date" value={form.eventDate || ''} onChange={(event) => update('eventDate', event.target.value)} /></label>
      <label className="form-field"><span>Waktu</span><input maxLength="80" value={form.timeNote} onChange={(event) => update('timeNote', event.target.value)} placeholder="Contoh: 19.30 WIB" /></label>
      <label className="form-field wide"><span>Tempat</span><input maxLength="140" value={form.location} onChange={(event) => update('location', event.target.value)} placeholder="Contoh: Daring via Zoom" /></label>
      <label className="form-field wide"><span>Tautan pendaftaran (Google Form)</span><input type="url" pattern="https://.+" maxLength="500" value={form.registrationUrl} onChange={(event) => update('registrationUrl', event.target.value)} placeholder="https://forms.gle/…" /></label>
      <label className="form-field wide"><span>Deskripsi singkat</span><textarea rows="4" maxLength="1200" value={form.description} onChange={(event) => update('description', event.target.value)} placeholder="Apa yang dibahas pada sesi ini…" /></label>
      <label className="form-field"><span>Status</span><select value={form.status} onChange={(event) => update('status', event.target.value)}><option>Draf</option><option>Terbit</option></select></label>
    </div><div className="modal-actions"><button type="button" className="button button-ghost" onClick={onClose}>Batal</button><button type="submit" className="button button-dark" disabled={saving}><Check size={16} /> {saving ? 'Menyimpan…' : editing ? 'Simpan perubahan' : 'Simpan kegiatan'}</button></div></form>
  </section></div>;
}

export function AdminActivities({ authors, notify }) {
  const { items, setItems, state } = useActivities(notify);
  const [modal, setModal] = useState(null);
  const save = async (form) => {
    const url = (form.registrationUrl || '').trim();
    if (!form.title.trim()) { notify('Isi judul sesi terlebih dahulu.', 'error'); return false; }
    if (url && !isRegistrationUrl(url)) { notify('Tautan pendaftaran harus diawali https://', 'error'); return false; }
    try {
      const saved = await upsertActivity({ ...form, title: form.title.trim(), registrationUrl: url });
      setItems((current) => current.some((item) => item.id === saved.id) ? current.map((item) => item.id === saved.id ? saved : item) : [saved, ...current]);
      notify(form.id ? 'Kegiatan diperbarui.' : 'Kegiatan baru berhasil ditambahkan.');
      return true;
    } catch (error) { notify(error.message, 'error'); return false; }
  };
  const remove = async (item) => {
    if (!window.confirm(`Hapus kegiatan “${item.title}”?`)) return;
    try {
      await deleteActivity(item.id);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      notify(`Kegiatan “${item.title}” dihapus.`, 'info');
    } catch (error) { notify(error.message, 'error'); }
  };
  return <div className="admin-activities"><div className="admin-page-heading"><div><span className="eyebrow">Sesi & kelas</span><h1>Kelola <em>kegiatan.</em></h1><p>Tambah sesi atau kelas bersama penulis, lengkap dengan tautan pendaftaran Google Form.</p></div><button className="button button-dark" onClick={() => setModal('add')}><Plus size={17} /> Tambah kegiatan</button></div>
    <section className="admin-panel author-manager-panel"><div className="author-manager-head"><span>Sesi</span><span>Jadwal</span><span>Status</span><span>Aksi</span></div>
      {items.map((item) => <div className="author-manager-row" key={item.id}><div className="author-identity"><span className="author-initials"><CalendarDays size={16} /></span><div><strong>{item.title}</strong><small>{item.speaker ? `Bersama ${item.speaker}` : 'Pembicara belum diisi'} · {isRegistrationUrl(item.registrationUrl) ? 'Tautan pendaftaran terpasang' : 'Belum ada tautan pendaftaran'}</small></div></div><span className="author-focus">{formatDate(item.eventDate) || 'Belum dijadwalkan'}</span><span className="author-focus">{item.status}</span><div className="manager-actions"><button title="Edit kegiatan" aria-label={`Edit ${item.title}`} onClick={() => setModal({ item })}><Edit3 size={16} /></button><button title="Hapus kegiatan" aria-label={`Hapus ${item.title}`} onClick={() => remove(item)}><Trash2 size={16} /></button></div></div>)}
      {state === 'ready' && !items.length && <div className="empty-state small"><CalendarDays size={24} /><p>Belum ada kegiatan. Tambahkan sesi pertama.</p></div>}
      {state === 'loading' && <div className="empty-state small"><p>Memuat kegiatan…</p></div>}
    </section>
    {modal && <ActivityModal initial={modal === 'add' ? null : modal.item} authors={authors} onClose={() => setModal(null)} onSave={save} />}
  </div>;
}
