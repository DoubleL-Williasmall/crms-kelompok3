import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout({ title, children }) {
  const { user, role, unreadNotifCount, logout, switchDemoRole } = useAuth();
  const navigate = useNavigate();

  const handleRoleSwitch = (e) => {
    const selected = e.target.value;
    switchDemoRole(selected);
    if (selected === 'ADMIN') navigate('/admin/dashboard');
    else if (selected === 'STAFF') navigate('/staff/dashboard');
    else if (selected === 'CUSTOMER') navigate('/customer/dashboard');
    else navigate('/');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Menu Navigasi berdasarkan Matriks RBAC Subbab 2.4 & Sitemap 11.2
  const getMenus = () => {
    if (role === 'ADMIN') {
      return [
        { to: '/admin/dashboard', label: 'Dashboard' },
        { to: '/admin/cars', label: 'Data Mobil' },
        { to: '/admin/categories', label: 'Kategori' },
        { to: '/admin/customers', label: 'Pelanggan' },
        { to: '/admin/staff', label: 'Staff' },
        { to: '/admin/bookings', label: 'Booking' },
        { to: '/admin/payments', label: 'Pembayaran' },
        { to: '/staff/pickup', label: 'Pickup' },
        { to: '/staff/return', label: 'Return' },
        { to: '/admin/reports', label: 'Laporan' },
        { to: '/notifications', label: 'Notifikasi', badge: unreadNotifCount },
        { to: '/profile', label: 'Profil' },
      ];
    }
    if (role === 'STAFF') {
      return [
        { to: '/staff/dashboard', label: 'Dashboard Staff' },
        { to: '/staff/pickup', label: 'Form Pickup' },
        { to: '/staff/return', label: 'Form Return' },
        { to: '/notifications', label: 'Notifikasi', badge: unreadNotifCount },
        { to: '/profile', label: 'Profil' },
      ];
    }
    if (role === 'CUSTOMER') {
      return [
        { to: '/customer/dashboard', label: 'Dashboard & Booking Saya' },
        { to: '/cars', label: 'Katalog Mobil' },
        { to: '/notifications', label: 'Notifikasi', badge: unreadNotifCount },
        { to: '/profile', label: 'Profil' },
      ];
    }
    return [];
  };

  const menus = getMenus();

  return (
    <div>
      {/* Top Navbar */}
      <header className="topbar">
        <div className="brand-group">
          <Link to="/" className="brand-logo">CRMS</Link>
          <span className="brand-sub">Car Rental Management System</span>
        </div>

        <div className="topbar-actions">
          <Link to="/" className="sidebar-link" style={{ color: '#fff' }}>Beranda</Link>
          <Link to="/cars" className="sidebar-link" style={{ color: '#fff' }}>Katalog</Link>

          {/* Simulasi Ganti Role untuk Pengujian 19 Halaman */}
          <select
            aria-label="Simulasi Role"
            className="role-switcher"
            value={role}
            onChange={handleRoleSwitch}
          >
            <option value="GUEST">Simulasi: Publik / Tamu</option>
            <option value="CUSTOMER">Simulasi: Customer</option>
            <option value="STAFF">Simulasi: Staff</option>
            <option value="ADMIN">Simulasi: Admin</option>
          </select>

          <span className="role-badge">
            Role: {role === 'GUEST' ? 'Publik' : role}
          </span>

          {user ? (
            <button type="button" onClick={handleLogout} className="btn btn-danger btn-sm">
              Keluar
            </button>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm">Masuk</Link>
          )}
        </div>
      </header>

      {/* Subheader Spesifikasi */}
      <div className="page-header-bar">
        <div className="page-header-title">{title}</div>
        <div className="page-header-meta">
          Zona Waktu: WIB (UTC+7) • Format Mata Uang: Rp1.000.000 • Responsif 360–1920 px
        </div>
      </div>

      {/* Body dengan Sidebar (jika Login) */}
      <div className="app-shell">
        {menus.length > 0 && (
          <aside className="sidebar">
            {menus.map((m) => (
              <NavLink
                key={m.to}
                to={m.to}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <span>{m.label}</span>
                {m.badge > 0 && <span className="notif-pill">{m.badge}</span>}
              </NavLink>
            ))}
          </aside>
        )}

        <main className="main-content">{children}</main>
      </div>

      {/* Footer */}
      <footer className="footer">
        CRMS v1.0 | Satu Lokasi Pengambilan &amp; Pengembalian (Banda Aceh) | UU PDP No. 27/2022
      </footer>
    </div>
  );
}