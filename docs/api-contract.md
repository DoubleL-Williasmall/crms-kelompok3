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

---

## Status Sinkronisasi Frontend (`src/services/apiClient.js`)

**Terakhir diperiksa:** 29 Desember 2026  
**Sumber:** Branch `frontend` (masih menggunakan simulasi `mockDB`)  
**Status Backend (Wawa):** Menunggu unggahan kode ke GitHub

### 1. Endpoint yang Sudah Ada Komentar Route di `apiClient.js`

- `GET /api/v1/categories` (`getCategories`)
- `GET /api/v1/cars` (`getCars`)
- `GET /api/v1/bookings` (`getBookings`)
- `POST /api/v1/bookings` (`createBooking`)
- `POST /api/v1/bookings/{id}/payments` (`recordPaymentOrRefund`)
- `POST /api/v1/bookings/{id}/pickup` (`processPickup`)
- `POST /api/v1/rentals/{id}/return` (`processReturn`)

### 2. Belum Ada Komentar Route / Perlu Dikonfirmasi dengan Backend

- **Auth (`login`, `register`, `logout`, `me`):** belum ada di objek `api` pada `apiClient.js`.
- **Categories:** `createCategory`, `deleteCategory`
- **Cars:** `getCarById`, `createCar`, `updateCarStatus`, `deactivateCar`
- **Bookings:** `decideBooking`, `cancelBooking`, `recordNoShow`
- **Users:** `getUsersByRole`, `createStaff`, `toggleUserActive`, `resetUserPassword`
- **Dashboard:** `getDashboardAdmin`
- **Notifications:** `getNotifications`, `markNotificationRead`, `markAllNotificationsRead`

### 3. Catatan Inkonsistensi Penamaan (Bahan Diskusi Bareng Wawa)

- **Gaya penulisan field:** `getDashboardAdmin` memakai _camelCase_ (`availableCars`, `pendingBookings`, `activeRentals`, `lateOrRefund`, `monthlyRevenue`, `chart6Months`), sedangkan modul lain memakai _snake_case_ (`daily_rate`, `booking_code`, `plate_number`, dll.).
- **Field Notifikasi:** di `mockDB.notifications` memakai `role_target`, sedangkan parameter filter pada `getNotifications` memakai `role`.
- **Parameter ID:** `createBooking` memakai `car_id`, sedangkan beberapa fungsi transaksi (`recordPaymentOrRefund`, `processPickup`, `processReturn`) menerima `bookingId`.
