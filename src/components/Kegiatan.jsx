// "Kegiatan": sesi dan kelas bersama penulis. Halaman publik, halaman rekap, dan pengelolaannya di panel admin.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, CalendarDays, Check, ChevronDown, Clock, Edit3, FileText, Images, MapPinned, Plus, Search, Trash2, UploadCloud, Users, Video, X } from 'lucide-react';
import { deleteActivity, loadActivities, upsertActivity } from '../lib/backend.js';
import { ACTIVITY_CATEGORIES, MAX_RECAP_PHOTOS, activityYears, categoryLabel, filterActivities, firstSessionDate, isHttpsUrl, normalizeRecap, normalizeSessions, recapSessionCount, splitActivities, youtubeEmbedUrl } from '../lib/activityRecap.js';
import { compressImage } from '../lib/imageCompress.js';

const formatDate = (value) => value
  ? new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  : '';
const sessionLabel = (session) => [formatDate(session.date), session.timeNote].filter(Boolean).join(' · ');

// Only https links are opened, so a stored value can never run a script.
export const isRegistrationUrl = isHttpsUrl;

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

// Jadwal: satu sesi tampil sebaris; beberapa sesi tampil sebagai daftar "Sesi 1, Sesi 2, …".
function ActivitySchedule({ item, limit }) {
  const sessions = item.sessions || [];
  const shown = limit ? sessions.slice(0, limit) : sessions;
  return <div className="activity-card-meta">
    {sessions.length > 1
      ? <ol className="activity-sessions">{shown.map((session, index) => <li key={index}><b>Sesi {index + 1}</b><span>{sessionLabel(session)}</span></li>)}{sessions.length > shown.length && <li className="activity-sessions-more">+{sessions.length - shown.length} sesi lainnya</li>}</ol>
      : sessions[0] ? <span><CalendarDays size={14} /> {sessionLabel(sessions[0])}</span> : null}
    {item.location && <span><MapPinned size={14} /> {item.location}</span>}
  </div>;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const dateParts = (value) => value ? { month: MONTHS[Number(value.slice(5, 7)) - 1] || '', day: String(Number(value.slice(8, 10))), year: value.slice(0, 4) } : null;

// Satu baris daftar: tanggal besar di kiri, lalu judul, waktu, tempat, dan tombol tindakan.
function ActivityRow({ item, navigate }) {
  const [open, setOpen] = useState(false);
  const sessions = item.sessions || [];
  const date = dateParts(firstSessionDate(item));
  const time = sessions.length > 1 ? `${sessions.length} sesi${sessions[0]?.timeNote ? ` · ${sessions[0].timeNote}` : ''}` : sessions[0]?.timeNote || '';
  const category = categoryLabel(item.category);
  const hasDetail = Boolean(item.description) || sessions.length > 1;
  return <article className={`event-row ${item.isFinished ? 'is-finished' : ''}`}>
    <div className="event-date">{date ? <><span>{date.month}</span><strong>{date.day}</strong><small>{date.year}</small></> : <span className="event-date-soon">Segera</span>}</div>
    <div className="event-body">
      {category && <span className="event-category">{category}</span>}
      <h3>{item.title}</h3>
      <ul className="event-meta">
        {time && <li><Clock size={14} /> {time}</li>}
        {item.location && <li><MapPinned size={14} /> {item.location}</li>}
        {item.speaker && <li><Users size={14} /> Bersama {item.speaker}</li>}
        {item.isFinished && item.recap.participantCount ? <li><Users size={14} /> {item.recap.participantCount.toLocaleString('id-ID')} peserta</li> : null}
        {item.isFinished && item.recap.videoUrl ? <li><Video size={14} /> Video tersedia</li> : null}
      </ul>
      {open && <div className="event-detail">
        {sessions.length > 1 && <ol className="activity-sessions">{sessions.map((session, index) => <li key={index}><b>Sesi {index + 1}</b><span>{sessionLabel(session)}</span></li>)}</ol>}
        {item.description && <p className="activity-description">{item.description}</p>}
      </div>}
      <div className="event-actions">
        {item.isFinished
          ? <button className="button button-dark" onClick={() => navigate(`/kegiatan/${item.id}`)}>Lihat Rekap <ArrowUpRight size={16} /></button>
          : isRegistrationUrl(item.registrationUrl)
            ? <a className="button button-dark" href={item.registrationUrl.trim()} target="_blank" rel="noopener noreferrer">Daftar sekarang <ArrowUpRight size={16} /></a>
            : <span className="activity-soon">Pendaftaran segera dibuka</span>}
        {hasDetail && <button type="button" className="text-button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>{open ? 'Tutup detail' : 'Lihat detail'}</button>}
      </div>
    </div>
  </article>;
}

const PAGE_SIZE = 6;

// Halaman Kegiatan: menu jenis kegiatan di kiri, daftar bertanggal besar di kanan.
// Tampilan awal menonjolkan "Akan Datang"; kegiatan yang selesai ada di Arsip dan di halaman tiap jenis.
export function ActivitiesPage({ navigate }) {
  const { items, state } = useActivities();
  const [view, setView] = useState('all');
  const [query, setQuery] = useState('');
  const [year, setYear] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const published = useMemo(() => items.filter((item) => item.status === 'Terbit'), [items]);
  const { upcoming, finished } = useMemo(() => splitActivities(published), [published]);
  const category = ACTIVITY_CATEGORIES.find((entry) => entry.slug === view);
  const isArchive = view === 'archive';
  const years = activityYears(finished);
  const upcomingList = filterActivities(upcoming, { query, category: category?.slug });
  const finishedList = filterActivities(finished, { query, category: category?.slug, year: isArchive ? year : '' });
  const finishedShown = finishedList.slice(0, visible);
  const filtered = Boolean(query.trim() || (isArchive && year));
  const open = (next) => { setView(next); setQuery(''); setYear(''); setVisible(PAGE_SIZE); };
  const listRef = useRef(null);
  // Nama jenis kegiatan di teks pengantar: buka jenisnya lalu bawa pengunjung ke daftarnya.
  const openFromHero = (slug) => { open(slug); listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const heading = isArchive ? 'Arsip Kegiatan' : category ? category.label : 'Akan Datang';
  const intro = isArchive ? 'Kegiatan yang telah selesai, lengkap dengan rekap, kesimpulan, dan dokumentasinya.'
    : category ? category.intro
      : 'Jadwal sesi dan kelas terdekat. Pilih jenis kegiatan di menu untuk melihat jadwal dan arsipnya.';
  const noMatch = <p className="events-empty">Tidak ada kegiatan yang cocok dengan pencarian. <button type="button" className="text-button" onClick={() => { setQuery(''); setYear(''); }}>Hapus pencarian</button></p>;

  return <div className="ideas-page activities-page">
    <section className="ideas-hero section-shell"><h1>Kegiatan<em>.</em></h1><p>Pustaka Alternatif menyelenggarakan berbagai kegiatan untuk edukasi publik, termasuk {ACTIVITY_CATEGORIES.map((entry, index) => <React.Fragment key={entry.slug}>{index === ACTIVITY_CATEGORIES.length - 1 ? 'serta ' : ''}<button type="button" className="hero-category-link" onClick={() => openFromHero(entry.slug)}>{entry.label}</button>{index < ACTIVITY_CATEGORIES.length - 1 ? ', ' : '.'}</React.Fragment>)}</p></section>
    <section className="ideas-list section-shell" ref={listRef}>
      {state === 'loading' ? <p className="activities-status">Memuat kegiatan…</p>
        : state === 'error' ? <p className="activities-status">Kegiatan belum dapat dimuat. Coba muat ulang halaman ini.</p>
          : <div className="events-layout">
            <nav className="events-nav" aria-label="Jenis kegiatan">
              <button type="button" aria-current={view === 'all'} onClick={() => open('all')}>Semua Kegiatan</button>
              {ACTIVITY_CATEGORIES.map((entry) => <button key={entry.slug} type="button" aria-current={view === entry.slug} onClick={() => open(entry.slug)}>{entry.label} <span>{published.filter((item) => item.category === entry.slug).length}</span></button>)}
              <button type="button" className="events-nav-archive" aria-current={isArchive} onClick={() => open('archive')}>Arsip · Telah Selesai <span>{finished.length}</span></button>
            </nav>
            <div className="events-main">
              <header className="events-head">
                <div><h2>{heading}</h2><p>{intro}</p></div>
                <div className="activities-filters">
                  <label className="activities-search"><Search size={15} /><input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setVisible(PAGE_SIZE); }} placeholder="Cari judul atau pembicara…" aria-label="Cari kegiatan" /></label>
                  {isArchive && years.length > 1 && <select value={year} onChange={(event) => { setYear(event.target.value); setVisible(PAGE_SIZE); }} aria-label="Filter tahun"><option value="">Semua tahun</option>{years.map((value) => <option key={value} value={value}>{value}</option>)}</select>}
                </div>
              </header>

              {!isArchive && <section className="events-section" aria-label="Akan Datang">
                {category && <h3 className="events-section-title">Akan Datang</h3>}
                {upcomingList.length ? <div className="events-list">{upcomingList.map((item) => <ActivityRow key={item.id} item={item} navigate={navigate} />)}</div>
                  : filtered ? noMatch
                    : <p className="events-empty">Belum ada jadwal terdekat. Jadwal berikutnya akan diumumkan di halaman ini.</p>}
              </section>}

              {(isArchive || category) && <section className="events-section" aria-label="Telah Selesai">
                {category && <h3 className="events-section-title">Telah Selesai</h3>}
                {finishedShown.length ? <>
                  <div className="events-list">{finishedShown.map((item) => <ActivityRow key={item.id} item={item} navigate={navigate} />)}</div>
                  {finishedList.length > finishedShown.length && <div className="activities-more"><button type="button" className="button button-ghost" onClick={() => setVisible((value) => value + PAGE_SIZE)}>Muat lebih banyak <span>({finishedList.length - finishedShown.length} lagi)</span></button></div>}
                </>
                  : filtered ? noMatch
                    : <p className="events-empty">Belum ada kegiatan yang selesai. Rekap setiap sesi akan tersedia di sini.</p>}
              </section>}

              {view === 'all' && finished.length > 0 && <div className="events-archive-link"><button type="button" className="text-button" onClick={() => open('archive')}>Lihat arsip kegiatan ({finished.length}) <ArrowUpRight size={15} /></button></div>}
            </div>
          </div>}
    </section>
  </div>;
}

// Halaman rekap sebuah kegiatan yang telah selesai.
export function ActivityRecapPage({ activityId, books, navigate }) {
  const { items, state } = useActivities();
  const item = items.find((entry) => String(entry.id) === String(activityId) && entry.status === 'Terbit' && entry.isFinished);
  const back = <button className="text-button recap-back" onClick={() => navigate('/kegiatan')}><ArrowLeft size={15} /> Kembali ke Kegiatan</button>;
  if (state === 'loading') return <div className="ideas-page recap-page"><section className="section-shell recap-shell"><p className="activities-status">Memuat rekap…</p></section></div>;
  if (!item) return <div className="ideas-page recap-page"><section className="section-shell recap-shell">{back}<div className="ideas-empty"><span className="eyebrow">Rekap kegiatan</span><h2>Rekap belum tersedia.</h2><p>{state === 'error' ? 'Rekap belum dapat dimuat. Coba muat ulang halaman ini.' : 'Kegiatan ini belum selesai atau rekapnya belum diterbitkan.'}</p></div></section></div>;

  const recap = item.recap;
  const embedUrl = youtubeEmbedUrl(recap.videoUrl);
  const recapBooks = recap.bookIds.map((id) => (books || []).find((book) => Number(book.id) === id)).filter(Boolean);
  const sessionTotal = recapSessionCount(item);
  const hasData = recap.participantCount || sessionTotal;
  const hasGallery = recap.photos.length || recap.driveUrl;
  const isEmpty = !hasData && !recap.conclusions.length && !recap.videoUrl && !hasGallery && !recapBooks.length;

  return <div className="ideas-page recap-page">
    <section className="section-shell recap-shell">
      {back}
      <header className="recap-header">
        <span className="eyebrow">Rekap kegiatan · Telah selesai</span>
        <h1>{item.title}</h1>
        {item.speaker && <p className="activity-speaker"><Users size={14} /> Bersama {item.speaker}</p>}
        <ActivitySchedule item={item} />
      </header>

      {isEmpty && <p className="activities-status">Rekap kegiatan ini sedang disiapkan.</p>}

      {hasData ? <section className="recap-block" aria-labelledby="recap-data"><h2 id="recap-data">Data Acara</h2>
        <div className="recap-stats">
          {recap.participantCount ? <div className="recap-stat"><strong>{recap.participantCount.toLocaleString('id-ID')}</strong><span>Peserta</span></div> : null}
          {sessionTotal ? <div className="recap-stat"><strong>{sessionTotal.toLocaleString('id-ID')}</strong><span>Sesi kegiatan</span></div> : null}
        </div>
      </section> : null}

      {recap.conclusions.length ? <section className="recap-block" aria-labelledby="recap-conclusions"><h2 id="recap-conclusions">Kesimpulan</h2>
        <ol className="recap-points">{recap.conclusions.map((point, index) => <li key={index}>{point}</li>)}</ol>
      </section> : null}

      {recap.videoUrl ? <section className="recap-block" aria-labelledby="recap-video"><h2 id="recap-video">Link Video</h2>
        {embedUrl && <div className="recap-video"><iframe src={embedUrl} title={`Tayangan ulang ${item.title}`} loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>}
        <a className="button button-ghost" href={recap.videoUrl} target="_blank" rel="noopener noreferrer">Tonton tayangan ulang <ArrowUpRight size={16} /></a>
      </section> : null}

      {hasGallery ? <section className="recap-block" aria-labelledby="recap-gallery"><h2 id="recap-gallery">Galeri Foto</h2>
        {recap.photos.length ? <div className="recap-gallery">{recap.photos.map((photo, index) => <figure key={`${photo.url}-${index}`}><img src={photo.url} alt={photo.name ? `${photo.name} bersama bukunya` : 'Peserta bersama bukunya'} loading="lazy" /><figcaption>{photo.name || 'Peserta'}</figcaption></figure>)}</div> : null}
        {recap.driveUrl ? <a className="button button-ghost recap-drive" href={recap.driveUrl} target="_blank" rel="noopener noreferrer"><Images size={16} /> Lihat semua foto peserta <ArrowUpRight size={16} /></a> : null}
      </section> : null}

      {recapBooks.length ? <section className="recap-block" aria-labelledby="recap-books"><h2 id="recap-books">Tautan Buku</h2>
        <div className="recap-books">{recapBooks.map((book) => {
          const canOrder = book.status === 'Telah terbit' && book.priceIdr;
          return <article className="recap-book" key={book.id}>
            <img src={book.image} alt={`Sampul ${book.title}`} loading="lazy" />
            <div><h3>{book.title}</h3><p>{book.author}{book.price ? ` · ${book.price}` : ''}</p>
              <div className="recap-book-actions">
                {canOrder ? <button className="button button-dark" onClick={() => navigate(`/checkout/${book.slug}`)}>Checkout buku <ArrowUpRight size={16} /></button> : null}
                <button className="text-button" onClick={() => navigate(`/buku/${book.slug}`)}>Lihat detail buku <ArrowUpRight size={15} /></button>
              </div>
            </div>
          </article>;
        })}</div>
      </section> : null}
    </section>
  </div>;
}

const emptyRecapForm = { participantCount: '', sessionCount: '', conclusionsText: '', videoUrl: '', photos: [], driveUrl: '', bookIds: [] };
const emptyActivity = { title: '', speaker: '', description: '', location: '', registrationUrl: '', status: 'Draf', isFinished: false, category: '' };
const emptySession = { date: '', timeNote: '' };

const toRecapForm = (recap) => {
  const clean = normalizeRecap(recap);
  return {
    participantCount: clean.participantCount ?? '',
    sessionCount: clean.sessionCount ?? '',
    conclusionsText: clean.conclusions.join('\n'),
    videoUrl: clean.videoUrl,
    photos: clean.photos,
    driveUrl: clean.driveUrl,
    bookIds: clean.bookIds,
  };
};

// Pemilih buku: satu kotak pencarian (judul atau penulis) dengan tombol panah yang membuka
// seluruh daftar buku urut abjad; buku terpilih tampil sebagai label yang bisa dihapus.
function BookPicker({ books, selectedIds, onToggle }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapper = useRef(null);
  const sorted = useMemo(() => [...(books || [])].sort((a, b) => String(a.title).localeCompare(String(b.title), 'id', { sensitivity: 'base' })), [books]);
  const needle = query.trim().toLowerCase();
  const options = needle ? sorted.filter((book) => `${book.title} ${book.author || ''}`.toLowerCase().includes(needle)) : sorted;
  const selected = selectedIds.map((id) => sorted.find((book) => Number(book.id) === id)).filter(Boolean);
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => { if (!wrapper.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  return <div className="book-picker" ref={wrapper} onKeyDown={(event) => { if (event.key === 'Escape' && open) { event.stopPropagation(); setOpen(false); } }}>
    <div className="book-picker-control">
      <Search size={15} />
      <input type="search" value={query} onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); setOpen(true); }} placeholder="Cari judul buku atau penulis…" aria-label="Cari buku yang dibahas" role="combobox" aria-expanded={open} aria-controls="book-picker-list" autoComplete="off" />
      <button type="button" className={open ? 'is-open' : ''} aria-label={open ? 'Tutup daftar buku' : 'Tampilkan semua buku'} title="Tampilkan semua buku (A–Z)" onClick={() => setOpen((value) => !value)}><ChevronDown size={17} /></button>
    </div>
    {open && <ul className="book-picker-list" id="book-picker-list" role="listbox" aria-multiselectable="true">
      {options.map((book) => {
        const checked = selectedIds.includes(Number(book.id));
        return <li key={book.id} role="option" aria-selected={checked}><button type="button" onClick={() => onToggle(Number(book.id))}><span><strong>{book.title}</strong><small>{book.author || 'Penulis belum diisi'}</small></span>{checked && <Check size={15} />}</button></li>;
      })}
      {!options.length && <li className="book-picker-empty">{sorted.length ? 'Tidak ada buku yang cocok.' : 'Belum ada buku di katalog.'}</li>}
    </ul>}
    {selected.length ? <div className="book-picker-chips">{selected.map((book) => <span key={book.id}>{book.title}<button type="button" aria-label={`Hapus ${book.title}`} onClick={() => onToggle(Number(book.id))}><X size={13} /></button></span>)}</div>
      : <small className="book-picker-hint">Belum ada buku dipilih.</small>}
  </div>;
}

function ActivityModal({ initial, authors, books, onClose, onSave, onUploadImage, notify }) {
  const editing = Boolean(initial);
  const [form, setForm] = useState(() => initial ? { ...emptyActivity, ...initial } : { ...emptyActivity });
  const [sessions, setSessions] = useState(() => initial?.sessions?.length ? initial.sessions.map((session) => ({ ...session })) : [{ ...emptySession }]);
  const [recap, setRecap] = useState(() => initial ? toRecapForm(initial.recap) : { ...emptyRecapForm });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const updateRecap = (key, value) => setRecap((current) => ({ ...current, [key]: value }));
  const updateSession = (index, key, value) => setSessions((current) => current.map((session, i) => i === index ? { ...session, [key]: value } : session));
  const filledSessions = normalizeSessions(sessions).length;
  const photoSlots = MAX_RECAP_PHOTOS - recap.photos.length;
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const saved = await onSave({
        ...form,
        sessions,
        recap: {
          participantCount: recap.participantCount,
          sessionCount: recap.sessionCount,
          conclusions: recap.conclusionsText.split('\n'),
          videoUrl: recap.videoUrl.trim(),
          photos: recap.photos,
          driveUrl: recap.driveUrl.trim(),
          bookIds: recap.bookIds,
        },
      });
      if (saved) onClose();
    } finally { setSaving(false); }
  };
  const addPhotos = async (fileList) => {
    const picked = Array.from(fileList || []);
    if (!picked.length) return;
    if (!onUploadImage) { notify?.('Unggah foto belum tersedia.', 'error'); return; }
    const files = picked.slice(0, Math.max(0, photoSlots));
    if (files.length < picked.length) notify?.(`Maksimal ${MAX_RECAP_PHOTOS} foto pilihan per kegiatan. Foto lainnya bisa dibagikan lewat tautan folder Google Drive.`, 'info');
    if (!files.length) return;
    setUploading(true);
    try {
      for (const file of files) {
        const url = await onUploadImage(await compressImage(file), `kegiatan-${form.title || 'rekap'}`);
        setRecap((current) => ({ ...current, photos: [...current.photos, { url, name: '' }].slice(0, MAX_RECAP_PHOTOS) }));
      }
    } catch (error) { notify?.(error.message, 'error'); } finally { setUploading(false); }
  };
  const setPhotoName = (index, name) => setRecap((current) => ({ ...current, photos: current.photos.map((photo, i) => i === index ? { ...photo, name } : photo) }));
  const removePhoto = (index) => setRecap((current) => ({ ...current, photos: current.photos.filter((_, i) => i !== index) }));
  const toggleBook = (id) => setRecap((current) => ({ ...current, bookIds: current.bookIds.includes(id) ? current.bookIds.filter((item) => item !== id) : [...current.bookIds, id] }));

  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="book-modal"><div className="modal-heading"><div><span className="eyebrow">Kegiatan / {editing ? 'Edit sesi' : 'Sesi baru'}</span><h2>{editing ? 'Edit' : 'Tambah'} <em>kegiatan.</em></h2><p>Sesi berstatus Terbit langsung tampil di halaman Kegiatan.</p></div><button className="close-button" type="button" aria-label="Tutup" onClick={onClose}><X size={19} /></button></div>
    <form onSubmit={submit}><div className="form-grid">
      <label className="form-field wide"><span>Judul sesi <b>*</b></span><input required maxLength="180" value={form.title} onChange={(event) => update('title', event.target.value)} placeholder="Contoh: Mendaras Polemik Kitab Suci" /></label>
      <label className="form-field wide"><span>Penulis / pembicara</span><input maxLength="140" list="activity-speakers" value={form.speaker} onChange={(event) => update('speaker', event.target.value)} placeholder="Nama penulis buku" /><datalist id="activity-speakers">{(authors || []).map((author) => <option key={author.id} value={author.name} />)}</datalist></label>
      <label className="form-field wide"><span>Jenis kegiatan</span><select value={form.category || ''} onChange={(event) => update('category', event.target.value)}><option value="">Belum dipilih (hanya tampil di Semua Kegiatan)</option>{ACTIVITY_CATEGORIES.map((entry) => <option key={entry.slug} value={entry.slug}>{entry.label}</option>)}</select></label>
      <div className="form-field wide"><span>Jadwal (tanggal dan waktu tiap sesi)</span>
        <div className="session-rows">{sessions.map((session, index) => <div className="session-row" key={index}>
          <b>Sesi {index + 1}</b>
          <input type="date" value={session.date} onChange={(event) => updateSession(index, 'date', event.target.value)} aria-label={`Tanggal sesi ${index + 1}`} />
          <input maxLength="80" value={session.timeNote} onChange={(event) => updateSession(index, 'timeNote', event.target.value)} placeholder="Contoh: 19.30 WIB" aria-label={`Waktu sesi ${index + 1}`} />
          <button type="button" title="Hapus sesi" aria-label={`Hapus sesi ${index + 1}`} disabled={sessions.length === 1} onClick={() => setSessions((current) => current.filter((_, i) => i !== index))}><Trash2 size={15} /></button>
        </div>)}</div>
        <button type="button" className="text-button session-add" onClick={() => setSessions((current) => [...current, { ...emptySession }])}><Plus size={15} /> Tambah sesi</button>
      </div>
      <label className="form-field wide"><span>Tempat</span><input maxLength="140" value={form.location} onChange={(event) => update('location', event.target.value)} placeholder="Contoh: Daring via Zoom" /></label>
      <label className="form-field wide"><span>Tautan pendaftaran (Google Form)</span><input type="url" pattern="https://.+" maxLength="500" value={form.registrationUrl} onChange={(event) => update('registrationUrl', event.target.value)} placeholder="https://forms.gle/…" /></label>
      <label className="form-field wide"><span>Deskripsi singkat</span><textarea rows="4" maxLength="4000" value={form.description} onChange={(event) => update('description', event.target.value)} placeholder="Apa yang dibahas pada sesi ini…" /></label>
      <label className="form-field"><span>Status</span><select value={form.status} onChange={(event) => update('status', event.target.value)}><option>Draf</option><option>Terbit</option></select></label>
      <label className="form-field recap-toggle"><span>Tahap acara</span><span className="recap-check"><input type="checkbox" checked={Boolean(form.isFinished)} onChange={(event) => update('isFinished', event.target.checked)} /> Acara telah selesai (tampilkan tombol Lihat Rekap)</span></label>

      {form.isFinished && <>
        <div className="form-field wide recap-form-title"><span className="eyebrow">Rekap kegiatan</span><p>Bagian yang dikosongkan tidak ditampilkan di halaman rekap.</p></div>
        <label className="form-field"><span>Jumlah peserta</span><input type="number" min="0" step="1" value={recap.participantCount} onChange={(event) => updateRecap('participantCount', event.target.value)} placeholder="Contoh: 120" /></label>
        <label className="form-field"><span>Jumlah sesi kegiatan</span><input type="number" min="0" step="1" value={recap.sessionCount} onChange={(event) => updateRecap('sessionCount', event.target.value)} placeholder={filledSessions ? `Otomatis dari jadwal: ${filledSessions}` : 'Contoh: 3'} /></label>
        <label className="form-field wide"><span>Kesimpulan (satu poin per baris)</span><textarea rows="6" maxLength="6000" value={recap.conclusionsText} onChange={(event) => updateRecap('conclusionsText', event.target.value)} placeholder={'Poin penting pertama hasil diskusi\nPoin penting kedua…'} /></label>
        <label className="form-field wide"><span>Link video tayangan ulang (YouTube atau lainnya)</span><input type="url" pattern="https://.+" maxLength="500" value={recap.videoUrl} onChange={(event) => updateRecap('videoUrl', event.target.value)} placeholder="https://youtu.be/…" /></label>
        <div className="form-field wide"><span>Galeri foto pilihan ({recap.photos.length}/{MAX_RECAP_PHOTOS})</span>
          <div className="recap-photo-list">{recap.photos.map((photo, index) => <div className="recap-photo-row" key={`${photo.url}-${index}`}><img src={photo.url} alt="" /><input maxLength="120" value={photo.name} onChange={(event) => setPhotoName(index, event.target.value)} placeholder="Nama peserta" aria-label={`Nama peserta foto ${index + 1}`} /><button type="button" title="Hapus foto" aria-label={`Hapus foto ${index + 1}`} onClick={() => removePhoto(index)}><Trash2 size={15} /></button></div>)}</div>
          {photoSlots > 0
            ? <label className="recap-photo-upload"><UploadCloud size={17} /><strong>{uploading ? 'Mengunggah foto…' : 'Tambah foto dari perangkat'}</strong><small>PNG, JPG, atau WEBP · otomatis diperkecil agar ringan · tersisa {photoSlots} foto</small><input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={uploading} onChange={(event) => { void addPhotos(event.target.files); event.target.value = ''; }} /></label>
            : <small className="book-picker-hint">Batas {MAX_RECAP_PHOTOS} foto pilihan tercapai. Hapus salah satu untuk mengganti, atau bagikan sisanya lewat folder Google Drive.</small>}
        </div>
        <label className="form-field wide"><span>Tautan folder Google Drive (semua foto peserta)</span><input type="url" pattern="https://.+" maxLength="500" value={recap.driveUrl} onChange={(event) => updateRecap('driveUrl', event.target.value)} placeholder="https://drive.google.com/drive/folders/…" /></label>
        <div className="form-field wide"><span>Tautan buku yang dibahas</span>
          <BookPicker books={books} selectedIds={recap.bookIds} onToggle={toggleBook} />
        </div>
      </>}
    </div><div className="modal-actions"><button type="button" className="button button-ghost" onClick={onClose}>Batal</button><button type="submit" className="button button-dark" disabled={saving || uploading}><Check size={16} /> {saving ? 'Menyimpan…' : editing ? 'Simpan perubahan' : 'Simpan kegiatan'}</button></div></form>
  </section></div>;
}

export function AdminActivities({ authors, books, notify, onUploadImage }) {
  const { items, setItems, state } = useActivities(notify);
  const [modal, setModal] = useState(null);
  const save = async (form) => {
    const url = (form.registrationUrl || '').trim();
    if (!form.title.trim()) { notify('Isi judul sesi terlebih dahulu.', 'error'); return false; }
    if (url && !isRegistrationUrl(url)) { notify('Tautan pendaftaran harus diawali https://', 'error'); return false; }
    if (form.recap?.videoUrl && !isHttpsUrl(form.recap.videoUrl)) { notify('Link video harus diawali https://', 'error'); return false; }
    if (form.recap?.driveUrl && !isHttpsUrl(form.recap.driveUrl)) { notify('Tautan folder Google Drive harus diawali https://', 'error'); return false; }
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
  return <div className="admin-activities"><div className="admin-page-heading"><div><span className="eyebrow">Sesi & kelas</span><h1>Kelola <em>kegiatan.</em></h1><p>Tambah sesi atau kelas bersama penulis, lengkap dengan tautan pendaftaran. Setelah acara selesai, tandai selesai dan isi rekapnya.</p></div><button className="button button-dark" onClick={() => setModal('add')}><Plus size={17} /> Tambah kegiatan</button></div>
    <section className="admin-panel author-manager-panel"><div className="author-manager-head"><span>Sesi</span><span>Jadwal</span><span>Status</span><span>Aksi</span></div>
      {items.map((item) => <div className="author-manager-row" key={item.id}><div className="author-identity"><span className="author-initials">{item.isFinished ? <FileText size={16} /> : <CalendarDays size={16} />}</span><div><strong>{item.title}</strong><small>{categoryLabel(item.category) || 'Jenis belum dipilih'} · {item.speaker ? `Bersama ${item.speaker}` : 'Pembicara belum diisi'} · {item.isFinished ? 'Rekap dapat dilihat pengunjung' : isRegistrationUrl(item.registrationUrl) ? 'Tautan pendaftaran terpasang' : 'Belum ada tautan pendaftaran'}</small></div></div><span className="author-focus">{formatDate(firstSessionDate(item)) || 'Belum dijadwalkan'}{item.sessions.length > 1 ? ` · ${item.sessions.length} sesi` : ''}</span><span className="author-focus">{item.status} · {item.isFinished ? 'Telah selesai' : 'Akan datang'}</span><div className="manager-actions"><button title={item.isFinished ? 'Edit kegiatan dan rekap' : 'Edit kegiatan'} aria-label={`Edit ${item.title}`} onClick={() => setModal({ item })}><Edit3 size={16} /></button><button title="Hapus kegiatan" aria-label={`Hapus ${item.title}`} onClick={() => remove(item)}><Trash2 size={16} /></button></div></div>)}
      {state === 'ready' && !items.length && <div className="empty-state small"><CalendarDays size={24} /><p>Belum ada kegiatan. Tambahkan sesi pertama.</p></div>}
      {state === 'loading' && <div className="empty-state small"><p>Memuat kegiatan…</p></div>}
    </section>
    {modal && <ActivityModal initial={modal === 'add' ? null : modal.item} authors={authors} books={books} onClose={() => setModal(null)} onSave={save} onUploadImage={onUploadImage} notify={notify} />}
  </div>;
}
