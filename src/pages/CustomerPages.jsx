import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { api } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { formatRupiah, formatDateTimeWIB } from '../utils/formatters';

/* 08. Dashboard Customer (Gambar 11.10 - FR-BKG-02, FR-BKG-04, FR-PAY-03, FR-HIS-01) */
export function CustomerDashboardPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadBookings = async () => {
    const res = await api.getBookings(user);
    if (res.success) setBookings(res.data);
  };

  useEffect(() => {
    loadBookings();
  }, [user]);

  const handleCancel = async (booking) => {
    const reason = window.prompt('Masukkan alasan pembatalan (5–255 karakter):');
    if (!reason) return;
    const res = await api.cancelBooking(booking.id, reason, 'CUSTOMER');
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) loadBookings();
  };

  const activeCount = bookings.filter((b) => ['CONFIRMED', 'PICKED_UP'].includes(b.status)).length;
  const pendingCount = bookings.filter((b) => b.status === 'PENDING').length;

  return (
    <Layout title="Dashboard Customer — Ringkasan Penyewaan">
      {feedback && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      <div className="metrics-grid">
        <div className="metric-card metric-blue">
          <div className="metric-label">Booking Aktif</div>
          <div className="metric-value">{activeCount}</div>
        </div>
        <div className="metric-card metric-yellow">
          <div className="metric-label">Menunggu Konfirmasi</div>
          <div className="metric-value">{pendingCount}</div>
        </div>
        <div className="metric-card metric-green">
          <div className="metric-label">Total Transaksi</div>
          <div className="metric-value">{bookings.length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Sisa Tagihan Aktif</div>
          <div className="metric-value">{formatRupiah(250000)}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Daftar Booking, Status &amp; Riwayat Saya</div>
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Kode</th>
                <th>Mobil</th>
                <th>Jadwal Mulai</th>
                <th>Status Booking</th>
                <th>Pembayaran</th>
                <th>Total Tagihan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.booking_code}</strong></td>
                  <td>{b.car_name}</td>
                  <td>{formatDateTimeWIB(b.start_at)}</td>
                  <td><span className="badge badge-info">{b.status}</span></td>
                  <td><span className="badge badge-warning">{b.payment_status}</span></td>
                  <td>{formatRupiah(b.total_rent + b.late_fee + b.damage_fee + b.fuel_fee)}</td>
                  <td style={{ display: 'flex', gap: '0.4rem' }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedBooking(b)}>
                      Rincian Tagihan
                    </button>
                    {['PENDING', 'CONFIRMED'].includes(b.status) && (
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleCancel(b)}>
                        Batalkan
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedBooking && (
        <div className="card">
          <div className="card-title">Rincian Tagihan — {selectedBooking.booking_code} (FR-PAY-03)</div>
          <p>Mobil: <strong>{selectedBooking.car_name} ({selectedBooking.plate_number})</strong></p>
          <p>Jadwal: {formatDateTimeWIB(selectedBooking.start_at)} s/d {formatDateTimeWIB(selectedBooking.end_at)}</p>
          <p>Total Sewa ({selectedBooking.duration_days} hari): {formatRupiah(selectedBooking.total_rent)}</p>
          <p>Denda &amp; Biaya Tambahan: {formatRupiah(selectedBooking.late_fee + selectedBooking.damage_fee + selectedBooking.fuel_fee)}</p>
          <p>Sudah Dibayar: <strong>{formatRupiah(selectedBooking.paid_amount)}</strong></p>
          <button type="button" className="btn btn-dark btn-sm" style={{ marginTop: '0.75rem' }} onClick={() => setSelectedBooking(null)}>
            Tutup Rincian
          </button>
        </div>
      )}
    </Layout>
  );
}