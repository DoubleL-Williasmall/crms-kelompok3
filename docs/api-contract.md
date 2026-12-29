# Kontrak REST API — CRMS Kelompok 3
Base URL: /api/v1

## Format Respons Standar
Sukses:
{
  "success": true,
  "message": "Pesan singkat",
  "data": {},
  "meta": null
}

Gagal:
{
  "success": false,
  "message": "Pesan kesalahan dalam bahasa Indonesia",
  "errors": {}
}

## Daftar Endpoint Utama
- Auth: POST /auth/register, POST /auth/login, POST /auth/logout, PUT /auth/password
- User: GET/PUT /profile, GET/PUT /customers, GET/POST/PUT /staff, POST /users/{id}/reset-password
- Mobil: GET/POST/PUT/DELETE /categories, GET/POST/PUT /cars, POST /cars/{id}/deactivate, PATCH /cars/{id}/status
- Booking: GET/POST /bookings, GET /bookings/{id}, POST /bookings/{id}/decision, POST /bookings/{id}/cancel, POST /bookings/{id}/no-show
- Transaksi & Bayar: POST /bookings/{id}/payments, POST /bookings/{id}/pickup, POST /rentals/{id}/return, PATCH /rentals/{id}/note
- Laporan & Notif: GET /dashboard, GET /reports/transactions, GET /reports/revenue, GET /notifications, PATCH /notifications/{id}/read, PATCH /notifications/read-all
