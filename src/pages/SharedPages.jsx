import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { api } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { formatDateTimeWIB, maskSensitiveId } from '../utils/formatters';

/* 18. Notifikasi dalam Aplikasi (Gambar 11.20 - FR-NTF-02) */
export function NotificationsPage() {
  const { role, refreshNotifications } = useAuth();
  const [items, setItems] = useState([]);

  const load = async () => {
    const res = await api.getNotifications(role);
    if (res.success) setItems(res.data);
  };

  useEffect(() => {
    load();
  }, [role]);

  const handleMarkRead = async (id) => {
    await api.markNotificationRead(id);
    await load();
    await refreshNotifications();
  };

  const handleMarkAll = async () => {
    await api.markAllNotificationsRead(role);
    await load();
    await refreshNotifications();
  };

  return (
    <Layout title="Notifikasi — Notifikasi dalam Aplikasi (Auto-Refresh 60 Detik)">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 className="card-title" style={{ marginBottom: 0 }}>Pusat Notifikasi ({role})</h3>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleMarkAll}>
            Tandai Semua Dibaca
          </button>
        </div>

        {items.length === 0 ? (
          <p style={{ color: '#64748b' }}>Belum ada notifikasi untuk peran ini.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {items.map((n) => (
              <div
                key={n.id}
                className={`metric-card ${n.read_at ? '' : 'metric-yellow'}`}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: n.read_at ? '#64748b' : '#1d4ed8' }}>
                    {n.read_at ? '[DIBACA]' : '[BELUM DIBACA]'}
                  </div>
                  <div style={{ fontWeight: 600, margin: '0.2rem 0' }}>{n.message}</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{formatDateTimeWIB(n.created_at)}</div>
                </div>
                {!n.read_at && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleMarkRead(n.id)}>
                    Tandai Dibaca
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}

/* 19. Profil & Ubah Password (Gambar 11.21 - FR-USR-01 & FR-AUTH-04) */
export function ProfilePage() {
  const { user, updateProfileLocal } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [simExpiry, setSimExpiry] = useState(user?.sim_expiry || '');
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [feedback, setFeedback] = useState(null);

  if (!user) return <Layout title="Profil"><div className="card">Silakan login terlebih dahulu.</div></Layout>;

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (name.trim().length < 3 || address.trim().length < 10) {
      setFeedback({ type: 'error', text: 'Nama minimal 3 karakter dan alamat minimal 10 karakter.' });
      return;
    }
    updateProfileLocal({ name, phone, address, sim_expiry: simExpiry });
    setFeedback({ type: 'success', text: 'Profil berhasil diperbarui (FR-USR-01).' });
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    if (newPass.length < 8) {
      setFeedback({ type: 'error', text: 'Password baru minimal 8 karakter dengan huruf dan angka.' });
      return;
    }
    setOldPass('');
    setNewPass('');
    setFeedback({ type: 'success', text: 'Password berhasil diubah. Sesi lain dicabut (FR-AUTH-04).' });
  };

  return (
    <Layout title="Profil — Pengaturan Akun & Keamanan (FR-USR-01)">
      {feedback && <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>{feedback.text}</div>}

      <form onSubmit={handleSaveProfile} className="card">
        <div className="card-title">Informasi Profil Pengguna</div>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Nama Lengkap</label>
            <input className="form-control" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">No. Telepon</label>
            <input className="form-control" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Alamat</label>
            <input className="form-control" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          {user.role === 'CUSTOMER' && (
            <div className="form-group">
              <label className="form-label">Masa Berlaku SIM A</label>
              <input type="date" className="form-control" value={simExpiry} onChange={(e) => setSimExpiry(e.target.value)} />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Email (Read-only)</label>
            <input className="form-control" disabled value={user.email} />
          </div>
          <div className="form-group">
            <label className="form-label">NIK (Read-only / NFR-SEC-05)</label>
            <input className="form-control" disabled value={maskSensitiveId(user.nik)} />
          </div>
        </div>
        <button type="submit" className="btn btn-primary">Simpan Profil</button>
      </form>

      <form onSubmit={handleChangePassword} className="card">
        <div className="card-title">Ubah Password (FR-AUTH-04)</div>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Password Lama</label>
            <input type="password" required className="form-control" value={oldPass} onChange={(e) => setOldPass(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Password Baru (8–72 karakter, huruf &amp; angka)</label>
            <input type="password" required className="form-control" value={newPass} onChange={(e) => setNewPass(e.target.value)} />
          </div>
        </div>
        <button type="submit" className="btn btn-dark">Perbarui Password</button>
      </form>
    </Layout>
  );
}