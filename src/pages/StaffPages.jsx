import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { api } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { formatDateTimeWIB, formatRupiah, calculateLateFee } from '../utils/formatters';

/* 07. Dashboard Staff (Gambar 11.9 - FR-TRX-01 & FR-CAR-05) */
export function StaffDashboardPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [cars, setCars] = useState([]);
  const [feedback, setFeedback] = useState(null);

  const loadData = async () => {
    const [bRes, cRes] = await Promise.all([api.getBookings(user), api.getCars({}, true)]);
    if (bRes.success) setBookings(bRes.data);
    if (cRes.success) setCars(cRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleCarStatus = async (car) => {
    const next = car.status === 'AVAILABLE' ? 'MAINTENANCE' : 'AVAILABLE';
    const res = await api.updateCarStatus(car.id, next);
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) loadData();
  };

  return (
    <Layout title="Dashboard Staff — Aktivitas Operasional">
      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <div className="metrics-grid">
        <div className="metric-card metric-blue">
          <div className="metric-label">Siap Pickup (CONFIRMED)</div>
          <div className="metric-value">{bookings.filter((b) => b.status === 'CONFIRMED').length}</div>
        </div>
        <div className="metric-card metric-green">
          <div className="metric-label">Sedang Disewa (PICKED_UP)</div>
          <div className="metric-value">{bookings.filter((b) => b.status === 'PICKED_UP').length}</div>
        </div>
        <div className="metric-card metric-red">
          <div className="metric-label">Sewa Terlambat</div>
          <div className="metric-value">
            {bookings.filter((b) => b.status === 'PICKED_UP' && new Date(b.end_at) < new Date()).length}
          </div>
        </div>
        <div className="metric-card metric-yellow">
          <div className="metric-label">Mobil MAINTENANCE</div>
          <div className="metric-value">{cars.filter((c) => c.status === 'MAINTENANCE').length}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Jadwal Pickup &amp; Return Operasional (WIB)</div>
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Kode</th>
                <th>Mobil</th>
                <th>Jadwal Mulai</th>
                <th>Jadwal Selesai</th>
                <th>Status Booking</th>
                <th>Pembayaran</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => {
                const isLate = b.status === 'PICKED_UP' && new Date(b.end_at) < new Date();
                return (
                  <tr key={b.id}>
                    <td><strong>{b.booking_code}</strong></td>
                    <td>{b.car_name}</td>
                    <td>{formatDateTimeWIB(b.start_at)}</td>
                    <td>
                      {formatDateTimeWIB(b.end_at)}{' '}
                      {isLate && <span className="badge badge-danger">TERLAMBAT</span>}
                    </td>
                    <td>{b.status}</td>
                    <td>{b.payment_status}</td>
                    <td>
                      {b.status === 'CONFIRMED' && (
                        <Link to="/staff/pickup" className="btn btn-primary btn-sm">Proses Pickup</Link>
                      )}
                      {b.status === 'PICKED_UP' && (
                        <Link to="/staff/return" className="btn btn-success btn-sm">Proses Return</Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Status Armada Kendaraan (FR-CAR-05)</div>
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Plat</th>
                <th>Mobil</th>
                <th>Odometer</th>
                <th>Status</th>
                <th>Ubah Status</th>
              </tr>
            </thead>
            <tbody>
              {cars.map((c) => (
                <tr key={c.id}>
                  <td>{c.plate_number}</td>
                  <td>{c.brand} {c.model}</td>
                  <td>{c.odometer.toLocaleString('id-ID')} km</td>
                  <td><span className="badge badge-info">{c.status}</span></td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={c.status === 'RENTED' || c.status === 'INACTIVE'}
                      onClick={() => handleToggleCarStatus(c)}
                    >
                      Set {c.status === 'AVAILABLE' ? 'MAINTENANCE' : 'AVAILABLE'}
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

/* 15. Form Pickup (Gambar 11.17 - FR-PCK-01) */
export function PickupFormPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [bookingId, setBookingId] = useState('');
  const [verified, setVerified] = useState(false);
  const [odometer, setOdometer] = useState('');
  const [fuelLevel, setFuelLevel] = useState('8');
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    api.getBookings(user).then((res) => {
      if (res.success) {
        const ready = res.data.filter((b) => b.status === 'CONFIRMED');
        setBookings(ready);
        if (ready[0]) setBookingId(String(ready[0].id));
      }
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await api.processPickup(bookingId, {
      verified_ktp_sim: verified,
      odometer,
      fuel_level: fuelLevel,
      notes,
    });
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
  };

  return (
    <Layout title="Pickup — Form Serah Terima Mobil (FR-PCK-01)">
      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card" style={{ maxWidth: '720px' }}>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Pilih Booking CONFIRMED</label>
            <select className="form-control" value={bookingId} onChange={(e) => setBookingId(e.target.value)}>
              <option value="">-- Pilih Booking --</option>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.booking_code} — {b.car_name} ({b.payment_status})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Odometer Awal (km)</label>
            <input type="number" min="0" className="form-control" required value={odometer} onChange={(e) => setOdometer(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Level Bahan Bakar Awal (Skala 0–8)</label>
            <input type="number" min="0" max="8" className="form-control" required value={fuelLevel} onChange={(e) => setFuelLevel(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Catatan Kondisi Kendaraan</label>
            <input type="text" className="form-control" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 600 }}>
            <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} />
            KTP asli dan SIM A penyewa telah diverifikasi fisik (BR-11)
          </label>
        </div>

        <button type="submit" className="btn btn-success">
          Simpan Transaksi Atomik Pickup
        </button>
      </form>
    </Layout>
  );
}

/* 16. Form Return (Gambar 11.18 - FR-RTN-01 & FR-RTN-02) */
export function ReturnFormPage() {
  const { user } = useAuth();
  const [rentals, setRentals] = useState([]);
  const [rentalId, setRentalId] = useState('');
  const [actualReturnAt, setActualReturnAt] = useState('2026-12-28T16:30');
  const [odometer, setOdometer] = useState('');
  const [fuelLevel, setFuelLevel] = useState('8');
  const [damageFee, setDamageFee] = useState('0');
  const [fuelFee, setFuelFee] = useState('0');
  const [notes, setNotes] = useState('');
  const [nextStatus, setNextStatus] = useState('AVAILABLE');
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    api.getBookings(user).then((res) => {
      if (res.success) {
        const active = res.data.filter((b) => b.status === 'PICKED_UP');
        setRentals(active);
        if (active[0]) setRentalId(String(active[0].id));
      }
    });
  }, []);

  const selectedRental = rentals.find((r) => String(r.id) === rentalId);
  const previewLateFee = selectedRental
    ? calculateLateFee(selectedRental.end_at, actualReturnAt, selectedRental.daily_rate_snapshot)
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await api.processReturn(rentalId, {
      actual_return_at: new Date(actualReturnAt).toISOString(),
      odometer,
      fuel_level: fuelLevel,
      damage_fee: damageFee,
      fuel_fee: fuelFee,
      notes,
      next_car_status: nextStatus,
    });
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
  };

  return (
    <Layout title="Return — Form Pengembalian Mobil (FR-RTN-01)">
      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card" style={{ maxWidth: '760px' }}>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Pilih Sewa Aktif (PICKED_UP)</label>
            <select className="form-control" value={rentalId} onChange={(e) => setRentalId(e.target.value)}>
              <option value="">-- Pilih Rental Aktif --</option>
              {rentals.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.rental_code || r.booking_code} — {r.car_name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Waktu Kembali Aktual (WIB)</label>
            <input type="datetime-local" className="form-control" required value={actualReturnAt} onChange={(e) => setActualReturnAt(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Odometer Akhir (km)</label>
            <input type="number" min="0" className="form-control" required value={odometer} onChange={(e) => setOdometer(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Level Bahan Bakar Akhir (0–8)</label>
            <input type="number" min="0" max="8" className="form-control" required value={fuelLevel} onChange={(e) => setFuelLevel(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Biaya Kerusakan (Rp)</label>
            <input type="number" min="0" className="form-control" value={damageFee} onChange={(e) => setDamageFee(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Biaya Bahan Bakar (Rp)</label>
            <input type="number" min="0" className="form-control" value={fuelFee} onChange={(e) => setFuelFee(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Status Mobil Setelahnya</label>
            <select className="form-control" value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
              <option value="AVAILABLE">AVAILABLE (Siap Disewa)</option>
              <option value="MAINTENANCE">MAINTENANCE (Perlu Perbaikan)</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Catatan Kondisi (Wajib bila biaya &gt; Rp0)</label>
            <input type="text" className="form-control" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <div className="metric-card metric-yellow" style={{ marginBottom: '1rem' }}>
          <div className="metric-label">Otomatisasi Denda Keterlambatan (BR-15)</div>
          <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>{formatRupiah(previewLateFee)}</div>
        </div>

        <button type="submit" className="btn btn-success">
          Simpan Transaksi Atomik Return
        </button>
      </form>
    </Layout>
  );
}