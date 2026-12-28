import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { api } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { formatRupiah, calculateRentalDuration } from '../utils/formatters';
import { validateRegistration, validateBookingForm } from '../utils/validators';

/* 01. Halaman Beranda (Gambar 11.3) */
export function HomePage() {
  const [featuredCars, setFeaturedCars] = useState([]);
  const [category, setCategory] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.getCars().then((res) => {
      if (res.success) setFeaturedCars(res.data.slice(0, 3));
    });
  }, []);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    navigate(`/cars?category=${encodeURIComponent(category)}`);
  };

  return (
    <Layout title="Beranda — Landing Page Aplikasi">
      <section className="hero-box">
        <h1>Sewa Mobil Lepas Kunci Terpercaya</h1>
        <p>
          Pemesanan online cepat, transparan, dan terverifikasi untuk satu lokasi pengambilan &amp; pengembalian.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/cars" className="btn btn-primary">Cari Mobil Sekarang</Link>
          <Link to="/login" className="btn btn-outline">Masuk Akun</Link>
        </div>
      </section>

      <form onSubmit={handleQuickSearch} className="card">
        <div className="form-grid-2" style={{ alignItems: 'end' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Kategori Kendaraan</label>
            <select className="form-control" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Semua Kategori</option>
              <option value="MPV">MPV</option>
              <option value="SUV">SUV</option>
              <option value="City Car">City Car</option>
            </select>
          </div>
          <div>
            <button type="submit" className="btn btn-success" style={{ width: '100%' }}>
              Filter Armada
            </button>
          </div>
        </div>
      </form>

      <h2 className="card-title">Armada Unggulan</h2>
      <div className="cars-grid">
        {featuredCars.map((car) => (
          <div key={car.id} className="card">
            <div style={{ background: '#dbeafe', height: '120px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1e40af', fontWeight: 700, marginBottom: '0.75rem' }}>
              [{car.brand} {car.model}]
            </div>
            <h3>{car.brand} {car.model}</h3>
            <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '0.25rem 0 0.6rem' }}>
              {car.category_name} • {car.transmission} • {car.seats} Kursi
            </p>
            <div style={{ fontWeight: 800, color: '#1d4ed8', marginBottom: '0.75rem' }}>
              {formatRupiah(car.daily_rate)}/hari
            </div>
            <Link to={`/cars/${car.id}`} className="btn btn-dark" style={{ width: '100%' }}>
              Lihat Detail &amp; Booking
            </Link>
          </div>
        ))}
      </div>
    </Layout>
  );
}

/* 02. Halaman Katalog Mobil (Gambar 11.4 - FR-SRC-01 & FR-SRC-02) */
export function CatalogPage() {
  const [cars, setCars] = useState([]);
  const [filters, setFilters] = useState({
    q: '',
    category: '',
    transmission: '',
    fuel_type: '',
    min_seats: '',
    max_rate: '',
    sort: 'rate_asc',
  });

  const loadCars = async (activeFilters = filters) => {
    const res = await api.getCars(activeFilters);
    if (res.success) setCars(res.data);
  };

  useEffect(() => {
    loadCars();
  }, []);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    loadCars(filters);
  };

  return (
    <Layout title="Katalog Mobil — Pencarian & Filter Kendaraan">
      <form onSubmit={handleFilterSubmit} className="card">
        <div className="card-title">Filter &amp; Pencarian Multi-Kriteria (AND)</div>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Kata kunci (merek/model)</label>
            <input
              type="text"
              className="form-control"
              placeholder="Contoh: Avanza, Brio..."
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Kategori</label>
            <select
              className="form-control"
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            >
              <option value="">Semua Kategori</option>
              <option value="MPV">MPV</option>
              <option value="SUV">SUV</option>
              <option value="City Car">City Car</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Transmisi</label>
            <select
              className="form-control"
              value={filters.transmission}
              onChange={(e) => setFilters({ ...filters, transmission: e.target.value })}
            >
              <option value="">Semua Transmisi</option>
              <option value="AUTOMATIC">Automatic</option>
              <option value="MANUAL">Manual</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Bahan Bakar</label>
            <select
              className="form-control"
              value={filters.fuel_type}
              onChange={(e) => setFilters({ ...filters, fuel_type: e.target.value })}
            >
              <option value="">Semua Bahan Bakar</option>
              <option value="BENSIN">Bensin</option>
              <option value="HYBRID">Hybrid</option>
              <option value="DIESEL">Diesel</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Kursi Minimal (2–16)</label>
            <input
              type="number"
              min="2"
              max="16"
              className="form-control"
              value={filters.min_seats}
              onChange={(e) => setFilters({ ...filters, min_seats: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Urutkan</label>
            <select
              className="form-control"
              value={filters.sort}
              onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
            >
              <option value="rate_asc">Tarif Terendah</option>
              <option value="rate_desc">Tarif Tertinggi</option>
              <option value="year_desc">Tahun Terbaru</option>
            </select>
          </div>
        </div>
        <button type="submit" className="btn btn-primary">Terapkan Filter</button>
      </form>

      <div style={{ marginBottom: '0.75rem', fontSize: '0.875rem', color: '#475569' }}>
        Menampilkan {cars.length} mobil tersedia (maks. 12/halaman)
      </div>

      {cars.length === 0 ? (
        <div className="card">Mobil tidak ditemukan.</div>
      ) : (
        <div className="cars-grid">
          {cars.map((car) => (
            <div key={car.id} className="card">
              <div style={{ background: '#e2e8f0', height: '110px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, marginBottom: '0.75rem' }}>
                {car.brand} {car.model} ({car.year})
              </div>
              <h4>{car.brand} {car.model}</h4>
              <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '0.25rem 0' }}>
                {car.category_name} • {car.seats} Kursi • {car.fuel_type}
              </p>
              <div style={{ fontWeight: 800, color: '#1d4ed8', margin: '0.5rem 0' }}>
                {formatRupiah(car.daily_rate)} / hari
              </div>
              <span className="badge badge-success" style={{ marginBottom: '0.75rem' }}>
                {car.status}
              </span>
              <Link to={`/cars/${car.id}`} className="btn btn-dark" style={{ width: '100%' }}>
                Lihat Detail &amp; Booking
              </Link>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}

/* 03. Halaman Detail / Booking (Gambar 11.5 - FR-SRC-03 & FR-BKG-01) */
export function CarDetailBookingPage() {
  const { id } = useParams();
  const { user, refreshNotifications } = useAuth();
  const navigate = useNavigate();

  const [car, setCar] = useState(null);
  const [startAt, setStartAt] = useState('2026-12-30T09:00');
  const [endAt, setEndAt] = useState('2027-01-01T09:00');
  const [notes, setNotes] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    api.getCarById(id).then((res) => {
      if (res.success) setCar(res.data);
    });
  }, [id]);

  if (!car) return <Layout title="Detail Mobil"><div className="card">Memuat data mobil...</div></Layout>;

  const durationDays = calculateRentalDuration(startAt, endAt);
  const estimatedTotal = durationDays * car.daily_rate;

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'CUSTOMER') {
      setFeedback({ type: 'error', text: 'Hanya akun berperan Customer yang dapat membuat booking (Subbab 2.4).' });
      return;
    }

    const validationErrors = validateBookingForm({
      start_at: startAt,
      end_at: endAt,
      agreed,
      user,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const res = await api.createBooking(
      {
        car_id: car.id,
        start_at: new Date(startAt).toISOString(),
        end_at: new Date(endAt).toISOString(),
        notes,
      },
      user
    );

    if (res.success) {
      await refreshNotifications();
      setFeedback({ type: 'success', text: res.message });
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  return (
    <Layout title="Detail / Booking — Pemesanan Kendaraan">
      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <div className="form-grid-2">
        <div className="card">
          <div style={{ background: '#dbeafe', height: '180px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1e40af', fontWeight: 700, marginBottom: '1rem' }}>
            [Galeri Foto Mobil — JPG/PNG ≤ 2MB]
          </div>
          <h2>{car.brand} {car.model} ({car.year}) — {car.plate_number}</h2>
          <p style={{ fontSize: '0.85rem', color: '#475569', margin: '0.5rem 0 1rem' }}>{car.description}</p>
          <div className="metrics-grid">
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="metric-label">Kategori</div>
              <strong>{car.category_name}</strong>
            </div>
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="metric-label">Transmisi</div>
              <strong>{car.transmission}</strong>
            </div>
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="metric-label">Bahan Bakar</div>
              <strong>{car.fuel_type}</strong>
            </div>
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="metric-label">Kapasitas</div>
              <strong>{car.seats} Kursi</strong>
            </div>
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="metric-label">Odometer</div>
              <strong>{car.odometer.toLocaleString('id-ID')} km</strong>
            </div>
            <div className="card" style={{ marginBottom: 0 }}>
              <div className="metric-label">Tarif Harian</div>
              <strong>{formatRupiah(car.daily_rate)}</strong>
            </div>
          </div>
          <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.85rem' }}>
            Syarat Sewa: Usia min. 21 tahun (BR-02), SIM A aktif (BR-03), jeda persiapan 2 jam (BR-08), jam operasional 08.00–20.00 WIB (BR-05).
          </p>
        </div>

        <form onSubmit={handleBookingSubmit} className="card">
          <div className="card-title">Form Pemesanan (FR-BKG-01)</div>
          <div className="form-group">
            <label className="form-label">Jadwal Mulai (WIB)</label>
            <input
              type="datetime-local"
              className="form-control"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Jadwal Selesai (WIB)</label>
            <input
              type="datetime-local"
              className="form-control"
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
            />
            {errors.schedule && <span className="error-text">{errors.schedule}</span>}
            {errors.sim && <span className="error-text">{errors.sim}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Catatan Opsional</label>
            <input
              type="text"
              className="form-control"
              placeholder="Contoh: Butuh kursi anak"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="metric-card metric-blue" style={{ marginBottom: '1rem' }}>
            <div style={{ fontSize: '0.82rem' }}>Durasi: {durationDays} Hari (BR-06)</div>
            <div style={{ fontSize: '0.82rem' }}>Tarif: {formatRupiah(car.daily_rate)} × {durationDays}</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '0.35rem' }}>
              Estimasi Total: {formatRupiah(estimatedTotal)}
            </div>
          </div>

          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem' }}>
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              Saya menyetujui syarat &amp; ketentuan sewa
            </label>
            {errors.agreed && <span className="error-text">{errors.agreed}</span>}
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            {user ? 'Ajukan Booking' : 'Login untuk Melanjutkan Booking'}
          </button>
        </form>
      </div>
    </Layout>
  );
}

/* 04. Halaman Login (Gambar 11.6 - FR-AUTH-02) */
export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('rahmi@example.com');
  const [password, setPassword] = useState('Password123');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = login(email, password);
    if (!res.success) {
      setError(res.message);
      return;
    }
    if (res.user.role === 'ADMIN') navigate('/admin/dashboard');
    else if (res.user.role === 'STAFF') navigate('/staff/dashboard');
    else navigate('/customer/dashboard');
  };

  return (
    <Layout title="Login — Halaman Autentikasi">
      <div className="card" style={{ maxWidth: '460px', margin: '1rem auto' }}>
        <h2 className="card-title">Masuk ke Sistem CRMS</h2>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Login
          </button>
        </form>
        <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.85rem' }}>
          Catatan keamanan: 5x gagal login mengunci akun 15 menit. Akun demo: <code>rahmi@example.com</code> (Customer), <code>staff@crms.ubbg.ac.id</code> (Staff), <code>admin@crms.ubbg.ac.id</code> (Admin).
        </p>
        <div style={{ marginTop: '0.75rem', fontSize: '0.85rem' }}>
          Belum punya akun? <Link to="/register">Daftar Customer</Link>
        </div>
      </div>
    </Layout>
  );
}

/* 05. Halaman Registrasi (Gambar 11.7 - FR-AUTH-01) */
export function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    phone: '',
    nik: '',
    birth_date: '',
    sim_number: '',
    sim_expiry: '',
    address: '',
  });
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validateRegistration(form);
    setErrors(errs);
    if (Object.keys(errs).length === 0) {
      alert('Registrasi Customer berhasil! Silakan masuk menggunakan akun Anda.');
      navigate('/login');
    }
  };

  return (
    <Layout title="Registrasi — Pendaftaran Customer">
      <form onSubmit={handleSubmit} className="card" style={{ maxWidth: '760px', margin: '0 auto' }}>
        <h2 className="card-title">Pendaftaran Akun Customer (FR-AUTH-01)</h2>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Nama Lengkap (3–100 karakter)</label>
            <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            {errors.name && <span className="error-text">{errors.name}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Email (unik)</label>
            <input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            {errors.email && <span className="error-text">{errors.email}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Password (8–72 karakter, huruf &amp; angka)</label>
            <input type="password" className="form-control" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            {errors.password && <span className="error-text">{errors.password}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Konfirmasi Password</label>
            <input type="password" className="form-control" value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} />
            {errors.password_confirmation && <span className="error-text">{errors.password_confirmation}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">No. Telepon (0 / +62, 10–15 digit)</label>
            <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            {errors.phone && <span className="error-text">{errors.phone}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">NIK (tepat 16 digit)</label>
            <input className="form-control" maxLength={16} value={form.nik} onChange={(e) => setForm({ ...form, nik: e.target.value })} />
            {errors.nik && <span className="error-text">{errors.nik}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Tanggal Lahir (min. 21 tahun)</label>
            <input type="date" className="form-control" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} />
            {errors.birth_date && <span className="error-text">{errors.birth_date}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">No. SIM A (12–16 digit)</label>
            <input className="form-control" maxLength={16} value={form.sim_number} onChange={(e) => setForm({ ...form, sim_number: e.target.value })} />
            {errors.sim_number && <span className="error-text">{errors.sim_number}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Masa Berlaku SIM A</label>
            <input type="date" className="form-control" value={form.sim_expiry} onChange={(e) => setForm({ ...form, sim_expiry: e.target.value })} />
            {errors.sim_expiry && <span className="error-text">{errors.sim_expiry}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Alamat (10–255 karakter)</label>
            <input className="form-control" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            {errors.address && <span className="error-text">{errors.address}</span>}
          </div>
        </div>
        <button type="submit" className="btn btn-success" style={{ width: '100%' }}>
          Daftar Akun Customer
        </button>
      </form>
    </Layout>
  );
}