import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { api } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { formatRupiah, formatDateTimeWIB, maskSensitiveId } from '../utils/formatters';
import { validateCarForm } from '../utils/validators';

/* 06. Dashboard Admin (Gambar 11.8 - FR-RPT-01) */
export function AdminDashboardPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.getDashboardAdmin().then((res) => {
      if (res.success) setStats(res.data);
    });
  }, []);

  if (!stats) return <Layout title="Dashboard Admin"><div className="card">Memuat metrik...</div></Layout>;

  const maxRev = Math.max(...stats.chart6Months.map((d) => d.revenue), 1);

  return (
    <Layout title="Dashboard Admin — Ringkasan Operasional">
      <div className="metrics-grid">
        <div className="metric-card metric-green">
          <div className="metric-label">Mobil Tersedia</div>
          <div className="metric-value">{stats.availableCars}</div>
        </div>
        <div className="metric-card metric-yellow">
          <div className="metric-label">Booking PENDING</div>
          <div className="metric-value">{stats.pendingBookings}</div>
        </div>
        <div className="metric-card metric-blue">
          <div className="metric-label">Sewa ACTIVE</div>
          <div className="metric-value">{stats.activeRentals}</div>
        </div>
        <div className="metric-card metric-red">
          <div className="metric-label">Terlambat / Refund</div>
          <div className="metric-value">{stats.lateOrRefund}</div>
        </div>
        <div className="metric-card metric-blue">
          <div className="metric-label">Pendapatan Bulan Ini</div>
          <div className="metric-value" style={{ fontSize: '1.15rem' }}>{formatRupiah(stats.monthlyRevenue)}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Grafik Pendapatan 6 Bulan Terakhir (BR-18)</div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem', height: '210px', paddingTop: '1rem' }}>
          {stats.chart6Months.map((item) => {
            const heightPct = Math.round((item.revenue / maxRev) * 160);
            return (
              <div key={item.month} style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: '0.7rem', color: '#475569', marginBottom: '0.25rem' }}>
                  {formatRupiah(item.revenue)}
                </div>
                <div
                  style={{
                    height: `${heightPct}px`,
                    backgroundColor: '#1d4ed8',
                    borderRadius: '6px 6px 0 0',
                    margin: '0 auto',
                    maxWidth: '56px',
                  }}
                />
                <div style={{ fontWeight: 700, fontSize: '0.8rem', marginTop: '0.4rem' }}>{item.month}</div>
              </div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}

/* 09. Data Mobil (Gambar 11.11 - FR-CAR-02 s/d FR-CAR-04) */
export function AdminCarsPage() {
  const [cars, setCars] = useState([]);
  const [form, setForm] = useState({
    category_name: 'MPV',
    plate_number: '',
    brand: '',
    model: '',
    year: 2025,
    transmission: 'AUTOMATIC',
    fuel_type: 'BENSIN',
    seats: 7,
    daily_rate: 350000,
    odometer: 0,
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState(null);

  const loadCars = () => api.getCars({}, true).then((res) => res.success && setCars(res.data));
  useEffect(() => { loadCars(); }, []);

  const handleAddCar = async (e) => {
    e.preventDefault();
    const errs = validateCarForm(form, photoFile);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const res = await api.createCar(form);
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) loadCars();
  };

  const handleDeactivate = async (id) => {
    if (!window.confirm('Nonaktifkan mobil ini (INACTIVE)?')) return;
    const res = await api.deactivateCar(id);
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) loadCars();
  };

  return (
    <Layout title="Data Mobil — CRUD Kendaraan (FR-CAR-02)">
      {feedback && <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>{feedback.text}</div>}

      <form onSubmit={handleAddCar} className="card">
        <div className="card-title">Tambah Armada Mobil Baru</div>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Nomor Polisi (Unik)</label>
            <input className="form-control" placeholder="BL 1234 AA" value={form.plate_number} onChange={(e) => setForm({ ...form, plate_number: e.target.value })} />
            {errors.plate_number && <span className="error-text">{errors.plate_number}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Kategori</label>
            <select className="form-control" value={form.category_name} onChange={(e) => setForm({ ...form, category_name: e.target.value })}>
              <option value="MPV">MPV</option>
              <option value="SUV">SUV</option>
              <option value="City Car">City Car</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Merek</label>
            <input className="form-control" placeholder="Toyota" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Model</label>
            <input className="form-control" placeholder="Avanza" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
            {errors.brand && <span className="error-text">{errors.brand}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Tahun (2000 – tahun depan)</label>
            <input type="number" className="form-control" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
            {errors.year && <span className="error-text">{errors.year}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Tarif Harian (Rp)</label>
            <input type="number" className="form-control" value={form.daily_rate} onChange={(e) => setForm({ ...form, daily_rate: e.target.value })} />
            {errors.daily_rate && <span className="error-text">{errors.daily_rate}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Kapasitas Kursi (2–16)</label>
            <input type="number" className="form-control" value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} />
            {errors.seats && <span className="error-text">{errors.seats}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Foto Mobil (JPG/PNG, maks. 2 MB)</label>
            <input type="file" accept="image/jpeg,image/png" className="form-control" onChange={(e) => setPhotoFile(e.target.files[0])} />
            {errors.photo && <span className="error-text">{errors.photo}</span>}
          </div>
        </div>
        <button type="submit" className="btn btn-primary">+ Simpan Mobil</button>
      </form>

      <div className="card">
        <div className="card-title">Daftar Seluruh Kendaraan</div>
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Plat</th>
                <th>Kendaraan</th>
                <th>Kategori</th>
                <th>Tarif/Hari</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {cars.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.plate_number}</strong></td>
                  <td>{c.brand} {c.model} ({c.year})</td>
                  <td>{c.category_name}</td>
                  <td>{formatRupiah(c.daily_rate)}</td>
                  <td><span className="badge badge-info">{c.status}</span></td>
                  <td>
                    {c.status !== 'INACTIVE' && (
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeactivate(c.id)}>
                        Nonaktifkan
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}

/* 10. Kategori Mobil (Gambar 11.12 - FR-CAR-01) */
export function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState(null);

  const load = () => api.getCategories().then((res) => res.success && setCategories(res.data));
  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (name.trim().length < 3 || name.trim().length > 50) {
      setFeedback({ type: 'error', text: 'Nama kategori harus 3–50 karakter.' });
      return;
    }
    const res = await api.createCategory({ name, description });
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) { setName(''); setDescription(''); load(); }
  };

  const handleDelete = async (id) => {
    const res = await api.deleteCategory(id);
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) load();
  };

  return (
    <Layout title="Kategori — Pengelolaan Kategori Mobil (FR-CAR-01)">
      {feedback && <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>{feedback.text}</div>}
      <form onSubmit={handleCreate} className="card">
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Nama Kategori (3–50 karakter)</label>
            <input className="form-control" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Deskripsi Opsional</label>
            <input className="form-control" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>
        <button type="submit" className="btn btn-primary">+ Tambah Kategori</button>
      </form>

      <div className="card">
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nama Kategori</th>
                <th>Deskripsi</th>
                <th>Jumlah Mobil</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td>{cat.id}</td>
                  <td><strong>{cat.name}</strong></td>
                  <td>{cat.description}</td>
                  <td>{cat.cars_count}</td>
                  <td>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(cat.id)}>
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}

/* 11. Pelanggan (Gambar 11.13 - FR-USR-02 & FR-USR-04) */
export function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [feedback, setFeedback] = useState(null);

  const load = () => api.getUsersByRole('CUSTOMER').then((res) => res.success && setCustomers(res.data));
  useEffect(() => { load(); }, []);

  const filtered = customers.filter((c) =>
    `${c.name} ${c.email} ${c.nik}`.toLowerCase().includes(keyword.toLowerCase())
  );

  const handleToggle = async (id) => {
    const res = await api.toggleUserActive(id);
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) load();
  };

  const handleResetPass = async (id) => {
    if (!window.confirm('Buat password sementara 12 karakter untuk pengguna ini?')) return;
    const res = await api.resetUserPassword(id);
    setFeedback({ type: 'success', text: res.message });
  };

  return (
    <Layout title="Pelanggan — Data Pelanggan (FR-USR-02)">
      {feedback && <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>{feedback.text}</div>}
      <div className="card">
        <div className="form-group">
          <label className="form-label">Cari Pelanggan (Nama / Email / NIK)</label>
          <input className="form-control" placeholder="Ketik kata kunci..." value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        </div>
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Nama</th>
                <th>Email</th>
                <th>NIK</th>
                <th>Telepon</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.email}</td>
                  <td>{c.nik}</td>
                  <td>{c.phone}</td>
                  <td>
                    <span className={`badge ${c.is_active ? 'badge-success' : 'badge-danger'}`}>
                      {c.is_active ? 'AKTIF' : 'NONAKTIF'}
                    </span>
                  </td>
                  <td style={{ display: 'flex', gap: '0.4rem' }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggle(c.id)}>
                      {c.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    <button type="button" className="btn btn-dark btn-sm" onClick={() => handleResetPass(c.id)}>
                      Reset Password
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}

/* 12. Staff (Gambar 11.14 - FR-USR-03) */
export function AdminStaffPage() {
  const [staffList, setStaffList] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [feedback, setFeedback] = useState(null);

  const load = () => api.getUsersByRole('STAFF').then((res) => res.success && setStaffList(res.data));
  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    const res = await api.createStaff(form);
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) { setForm({ name: '', email: '', phone: '' }); load(); }
  };

  return (
    <Layout title="Staff — Pengelolaan Akun Staff (FR-USR-03)">
      {feedback && <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>{feedback.text}</div>}
      <form onSubmit={handleAdd} className="card">
        <div className="card-title">Tambah Akun Staff Baru</div>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Nama Lengkap</label>
            <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Email Staff</label>
            <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">No. Telepon</label>
            <input className="form-control" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
        </div>
        <button type="submit" className="btn btn-primary">+ Simpan Akun Staff</button>
      </form>

      <div className="card">
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Nama</th>
                <th>Email</th>
                <th>Telepon</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {staffList.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.name}</strong></td>
                  <td>{s.email}</td>
                  <td>{s.phone}</td>
                  <td>{s.is_active ? 'AKTIF' : 'NONAKTIF'}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={async () => {
                        const res = await api.toggleUserActive(s.id);
                        setFeedback({ type: 'success', text: res.message });
                        load();
                      }}
                    >
                      Ubah Status Aktif
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}

/* 13. Booking Admin (Gambar 11.15 - FR-BKG-03, FR-BKG-04, FR-TRX-03) */
export function AdminBookingsPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [feedback, setFeedback] = useState(null);

  const load = () => api.getBookings(user).then((res) => res.success && setBookings(res.data));
  useEffect(() => { load(); }, []);

  const handleDecision = async (id, decision) => {
    let reason = '';
    if (decision === 'REJECTED') {
      reason = window.prompt('Alasan penolakan booking (wajib 5–255 karakter):') || '';
      if (!reason) return;
    }
    const res = await api.decideBooking(id, decision, reason);
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) load();
  };

  const handleNoShow = async (id) => {
    if (!window.confirm('Catat sebagai NO-SHOW (biaya 1 tarif harian)?')) return;
    const res = await api.recordNoShow(id);
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) load();
  };

  return (
    <Layout title="Booking — Konfirmasi, Penolakan & No-Show">
      {feedback && <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>{feedback.text}</div>}
      <div className="card">
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Kode</th>
                <th>Pelanggan</th>
                <th>Mobil</th>
                <th>Jadwal Mulai</th>
                <th>Total</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.booking_code}</strong></td>
                  <td>{b.customer_name}</td>
                  <td>{b.car_name}</td>
                  <td>{formatDateTimeWIB(b.start_at)}</td>
                  <td>{formatRupiah(b.total_rent)}</td>
                  <td><span className="badge badge-info">{b.status}</span></td>
                  <td style={{ display: 'flex', gap: '0.4rem' }}>
                    {b.status === 'PENDING' && (
                      <>
                        <button type="button" className="btn btn-success btn-sm" onClick={() => handleDecision(b.id, 'CONFIRMED')}>
                          Konfirmasi
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDecision(b.id, 'REJECTED')}>
                          Tolak
                        </button>
                      </>
                    )}
                    {b.status === 'CONFIRMED' && (
                      <button type="button" className="btn btn-dark btn-sm" onClick={() => handleNoShow(b.id)}>
                        Catat No-Show
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}

/* 14. Pembayaran & Refund (Gambar 11.16 - FR-PAY-01 & FR-PAY-02) */
export function AdminPaymentsPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [type, setType] = useState('PAYMENT');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('TRANSFER');
  const [reference, setReference] = useState('');
  const [feedback, setFeedback] = useState(null);

  const load = () => api.getBookings(user).then((res) => {
    if (res.success) {
      setBookings(res.data);
      if (res.data[0] && !selectedId) setSelectedId(String(res.data[0].id));
    }
  });
  useEffect(() => { load(); }, []);

  const handleRecord = async (e) => {
    e.preventDefault();
    const res = await api.recordPaymentOrRefund(selectedId, { type, amount, method, reference });
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) { setAmount(''); setReference(''); load(); }
  };

  return (
    <Layout title="Pembayaran — Pencatatan Pembayaran & Refund">
      {feedback && <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>{feedback.text}</div>}
      <form onSubmit={handleRecord} className="card">
        <div className="card-title">Catat Pembayaran / Pengembalian Dana (Refund)</div>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Pilih Kode Booking</label>
            <select className="form-control" value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.booking_code} — {b.customer_name} ({b.payment_status})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Jenis Pencatatan</label>
            <select className="form-control" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="PAYMENT">Pembayaran Masuk (PAYMENT)</option>
              <option value="REFUND">Pengembalian Dana (REFUND)</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Nominal (Rp)</label>
            <input type="number" min="1" required className="form-control" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Metode</label>
            <select className="form-control" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="TRANSFER">TRANSFER</option>
              <option value="CASH">CASH (Tunai)</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Nomor Referensi (Wajib untuk Transfer)</label>
            <input className="form-control" value={reference} onChange={(e) => setReference(e.target.value)} />
          </div>
        </div>
        <button type="submit" className="btn btn-success">Simpan Catatan Keuangan</button>
      </form>

      <div className="card">
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Kode</th>
                <th>Status Booking</th>
                <th>Tagihan Total</th>
                <th>Terbayar</th>
                <th>Refund</th>
                <th>Status Pembayaran</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.booking_code}</strong></td>
                  <td>{b.status}</td>
                  <td>{formatRupiah(b.total_rent + b.late_fee + b.damage_fee + b.fuel_fee + b.cancellation_fee)}</td>
                  <td>{formatRupiah(b.paid_amount)}</td>
                  <td>{formatRupiah(b.refunded_amount)}</td>
                  <td><span className="badge badge-warning">{b.payment_status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}

/* 17. Laporan Transaksi & Pendapatan (Gambar 11.19 - FR-RPT-02 & FR-RPT-03) */
export function AdminReportsPage() {
  const rows = [
    { period: 'Des 2026', car: 'Toyota Avanza Veloz', payment: 10500000, refund: 0 },
    { period: 'Des 2026', car: 'Honda HR-V SE', payment: 8250000, refund: 550000 },
    { period: 'Des 2026', car: 'Toyota Agya GR Sport', payment: 6500000, refund: 200000 },
  ];

  // Ekspor CSV sesuai FR-RPT-02 & FR-RPT-03
  const handleExportCSV = () => {
    const header = 'Periode,Mobil,Total Pembayaran,Total Refund,Pendapatan Bersih\n';
    const csvBody = rows
      .map((r) => `${r.period},${r.car},${r.payment},${r.refund},${r.payment - r.refund}`)
      .join('\n');
    const blob = new Blob([header + csvBody], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Laporan_Pendapatan_CRMS_2026.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Layout title="Laporan — Laporan Transaksi & Pendapatan (BR-18)">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div>
            <strong>Periode: 01-12-2026 s/d 28-12-2026 (Maks. 366 Hari)</strong>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Rumus BR-18: Pendapatan Bersih = Total Pembayaran − Total Refund</div>
          </div>
          <button type="button" className="btn btn-primary" onClick={handleExportCSV}>
            Ekspor CSV
          </button>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Periode</th>
                <th>Mobil</th>
                <th>Pembayaran</th>
                <th>Refund</th>
                <th>Pendapatan Bersih</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.period}</td>
                  <td>{r.car}</td>
                  <td>{formatRupiah(r.payment)}</td>
                  <td>{formatRupiah(r.refund)}</td>
                  <td><strong>{formatRupiah(r.payment - r.refund)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}