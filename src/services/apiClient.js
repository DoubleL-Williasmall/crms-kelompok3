import { calculateLateFee, calculateRentalDuration } from '../utils/formatters';

// Mock State In-Memory (Simulasi Database MySQL 8 CRMS)
const mockDB = {
  categories: [
    { id: 1, name: 'MPV', description: 'Multi Purpose Vehicle keluarga nyaman', cars_count: 3 },
    { id: 2, name: 'SUV', description: 'Sport Utility Vehicle tangguh', cars_count: 2 },
    { id: 3, name: 'City Car', description: 'Mobil ringkas hemat bahan bakar', cars_count: 2 },
  ],
  cars: [
    {
      id: 1,
      category_id: 1,
      category_name: 'MPV',
      plate_number: 'BL 1234 XY',
      brand: 'Toyota',
      model: 'Avanza Veloz',
      year: 2024,
      color: 'Putih Mutiara',
      transmission: 'AUTOMATIC',
      fuel_type: 'BENSIN',
      seats: 7,
      daily_rate: 350000,
      odometer: 18450,
      status: 'AVAILABLE',
      description: 'Kondisi prima, AC double blower, audio layar sentuh.',
    },
    {
      id: 2,
      category_id: 2,
      category_name: 'SUV',
      plate_number: 'BL 8812 AB',
      brand: 'Honda',
      model: 'HR-V SE',
      year: 2025,
      color: 'Hitam',
      transmission: 'AUTOMATIC',
      fuel_type: 'BENSIN',
      seats: 5,
      daily_rate: 550000,
      odometer: 9200,
      status: 'AVAILABLE',
      description: 'Sunroof panoramik, Honda Sensing, kabin luas.',
    },
    {
      id: 3,
      category_id: 3,
      category_name: 'City Car',
      plate_number: 'BL 4410 CD',
      brand: 'Toyota',
      model: 'Agya GR Sport',
      year: 2024,
      color: 'Merah',
      transmission: 'MANUAL',
      fuel_type: 'BENSIN',
      seats: 5,
      daily_rate: 250000,
      odometer: 21300,
      status: 'AVAILABLE',
      description: 'Lincah untuk dalam kota Banda Aceh, irit BBM.',
    },
    {
      id: 4,
      category_id: 1,
      category_name: 'MPV',
      plate_number: 'BL 9011 EF',
      brand: 'Toyota',
      model: 'Innova Zenix Hybrid',
      year: 2025,
      color: 'Silver',
      transmission: 'AUTOMATIC',
      fuel_type: 'HYBRID',
      seats: 7,
      daily_rate: 650000,
      odometer: 6500,
      status: 'AVAILABLE',
      description: 'Captain seat, efisiensi bahan bakar hybrid.',
    },
    {
      id: 5,
      category_id: 2,
      category_name: 'SUV',
      plate_number: 'BL 3321 GH',
      brand: 'Daihatsu',
      model: 'Terios R',
      year: 2023,
      color: 'Putih',
      transmission: 'MANUAL',
      fuel_type: 'BENSIN',
      seats: 7,
      daily_rate: 400000,
      odometer: 34100,
      status: 'MAINTENANCE',
      description: 'Servis berkala 35.000 km.',
    },
    {
      id: 6,
      category_id: 3,
      category_name: 'City Car',
      plate_number: 'BL 7719 IJ',
      brand: 'Honda',
      model: 'Brio RS',
      year: 2024,
      color: 'Kuning',
      transmission: 'AUTOMATIC',
      fuel_type: 'BENSIN',
      seats: 5,
      daily_rate: 275000,
      odometer: 14200,
      status: 'AVAILABLE',
      description: 'Sporty, nyaman untuk perjalanan harian.',
    },
  ],
  users: [
    {
      id: 1,
      name: 'Admin Utama CRMS',
      email: 'admin@crms.ubbg.ac.id',
      role: 'ADMIN',
      phone: '08116800111',
      nik: '1171010101900001',
      sim_number: '900111223344',
      sim_expiry: '2029-12-31',
      address: 'Jl. Tgk. Chik Ditiro No. 1, Banda Aceh',
      is_active: true,
    },
    {
      id: 2,
      name: 'Petugas Lapangan Staff',
      email: 'staff@crms.ubbg.ac.id',
      role: 'STAFF',
      phone: '08126900222',
      nik: '1171020202950002',
      sim_number: '950222334455',
      sim_expiry: '2028-10-15',
      address: 'Jl. Nyak Adam Kamil, Banda Aceh',
      is_active: true,
    },
    {
      id: 3,
      name: 'Rahmi Mariati',
      email: 'rahmi@example.com',
      role: 'CUSTOMER',
      phone: '081234567890',
      nik: '1171034508991234',
      birth_date: '1999-08-15',
      sim_number: '99081512345678',
      sim_expiry: '2029-08-15',
      address: 'Jl. Teuku Umar No. 12, Banda Aceh',
      is_active: true,
    },
  ],
  bookings: [
    {
      id: 101,
      booking_code: 'BK-20261228-0012',
      customer_id: 3,
      customer_name: 'Rahmi Mariati',
      car_id: 1,
      car_name: 'Toyota Avanza Veloz',
      plate_number: 'BL 1234 XY',
      start_at: '2026-12-29T02:00:00Z', // 09:00 WIB
      end_at: '2026-12-31T02:00:00Z',   // 09:00 WIB
      duration_days: 2,
      daily_rate_snapshot: 350000,
      total_rent: 700000,
      late_fee: 0,
      damage_fee: 0,
      fuel_fee: 0,
      cancellation_fee: 0,
      paid_amount: 700000,
      refunded_amount: 0,
      status: 'CONFIRMED',
      payment_status: 'PAID',
      notes: 'Butuh kursi anak jika tersedia',
      cancel_reason: '',
      created_at: '2026-12-27T07:50:00Z',
    },
    {
      id: 102,
      booking_code: 'BK-20261228-0015',
      customer_id: 3,
      customer_name: 'Rahmi Mariati',
      car_id: 2,
      car_name: 'Honda HR-V SE',
      plate_number: 'BL 8812 AB',
      start_at: '2026-12-27T02:00:00Z',
      end_at: '2026-12-28T07:00:00Z', // 14:00 WIB (Terlambat saat ini)
      duration_days: 2,
      daily_rate_snapshot: 550000,
      total_rent: 1100000,
      late_fee: 0,
      damage_fee: 0,
      fuel_fee: 0,
      cancellation_fee: 0,
      paid_amount: 1100000,
      refunded_amount: 0,
      status: 'PICKED_UP',
      payment_status: 'PAID',
      rental_code: 'RT-20261227-0004',
      pickup_odometer: 9200,
      pickup_fuel: 8,
      notes: '',
      created_at: '2026-12-26T04:10:00Z',
    },
    {
      id: 103,
      booking_code: 'BK-20261228-0018',
      customer_id: 3,
      customer_name: 'Rahmi Mariati',
      car_id: 3,
      car_name: 'Toyota Agya GR Sport',
      plate_number: 'BL 4410 CD',
      start_at: '2026-12-30T03:00:00Z',
      end_at: '2026-12-31T03:00:00Z',
      duration_days: 1,
      daily_rate_snapshot: 250000,
      total_rent: 250000,
      late_fee: 0,
      damage_fee: 0,
      fuel_fee: 0,
      cancellation_fee: 0,
      paid_amount: 0,
      refunded_amount: 0,
      status: 'PENDING',
      payment_status: 'UNPAID',
      notes: '',
      created_at: '2026-12-28T07:50:00Z',
    },
  ],
  notifications: [
    {
      id: 1,
      role_target: 'ADMIN',
      message: 'Booking baru BK-20261228-0018 menunggu konfirmasi Admin.',
      created_at: '2026-12-28T07:50:00Z',
      read_at: null,
    },
    {
      id: 2,
      role_target: 'CUSTOMER',
      message: 'Pengingat H-1: Jadwal pickup BK-20261228-0012 pukul 09:00 WIB.',
      created_at: '2026-12-28T02:00:00Z',
      read_at: null,
    },
    {
      id: 3,
      role_target: 'STAFF',
      message: 'Sewa aktif RT-20261227-0004 (Honda HR-V SE) telah melewati jadwal pengembalian.',
      created_at: '2026-12-28T08:05:00Z',
      read_at: null,
    },
    {
      id: 4,
      role_target: 'CUSTOMER',
      message: 'Pembayaran lunas (PAID) dicatat untuk BK-20261228-0012.',
      created_at: '2026-12-27T09:15:00Z',
      read_at: '2026-12-27T10:00:00Z',
    },
  ],
};

// Helper kontrak respons JSON Bab 8.4: { success, message, data, meta }
function ok(data, message = 'Berhasil', meta = null) {
  return Promise.resolve({ success: true, message, data, meta });
}

function fail(message, errors = {}) {
  return Promise.resolve({ success: false, message, errors });
}

export const api = {
  // GET /api/v1/categories
  getCategories: () => ok([...mockDB.categories]),

  createCategory: (payload) => {
    if (mockDB.categories.some((c) => c.name.toLowerCase() === payload.name.toLowerCase())) {
      return fail('Nama kategori sudah terdaftar (FR-CAR-01).', { name: 'Nama kategori harus unik.' });
    }
    const item = { id: Date.now(), name: payload.name, description: payload.description || '', cars_count: 0 };
    mockDB.categories.push(item);
    return ok(item, 'Kategori berhasil ditambahkan.');
  },

  deleteCategory: (id) => {
    const cat = mockDB.categories.find((c) => c.id === id);
    if (cat && cat.cars_count > 0) {
      return fail('Kategori tidak dapat dihapus karena masih digunakan oleh mobil (FR-CAR-01).');
    }
    mockDB.categories = mockDB.categories.filter((c) => c.id !== id);
    return ok(null, 'Kategori berhasil dihapus.');
  },

  // GET /api/v1/cars
  getCars: (filters = {}, includeAll = false) => {
    let list = [...mockDB.cars];
    if (!includeAll) {
      list = list.filter((c) => c.status !== 'INACTIVE' && c.status !== 'MAINTENANCE');
    }
    if (filters.q) {
      const q = filters.q.toLowerCase();
      list = list.filter((c) => `${c.brand} ${c.model}`.toLowerCase().includes(q));
    }
    if (filters.category) {
      list = list.filter((c) => c.category_name === filters.category);
    }
    if (filters.transmission) {
      list = list.filter((c) => c.transmission === filters.transmission);
    }
    if (filters.fuel_type) {
      list = list.filter((c) => c.fuel_type === filters.fuel_type);
    }
    if (filters.min_seats) {
      list = list.filter((c) => c.seats >= Number(filters.min_seats));
    }
    if (filters.max_rate) {
      list = list.filter((c) => c.daily_rate <= Number(filters.max_rate));
    }
    if (filters.sort === 'rate_asc') list.sort((a, b) => a.daily_rate - b.daily_rate);
    if (filters.sort === 'rate_desc') list.sort((a, b) => b.daily_rate - a.daily_rate);
    if (filters.sort === 'year_desc') list.sort((a, b) => b.year - a.year);

    return ok(list, 'Daftar mobil berhasil dimuat.', { total: list.length, per_page: 12 });
  },

  getCarById: (id) => {
    const car = mockDB.cars.find((c) => c.id === Number(id));
    if (!car) return fail('Mobil tidak ditemukan.');
    return ok(car);
  },

  createCar: (payload) => {
    if (mockDB.cars.some((c) => c.plate_number.toLowerCase() === payload.plate_number.toLowerCase())) {
      return fail('Nomor polisi sudah terdaftar (BR-01).', { plate_number: 'Nomor polisi harus unik.' });
    }
    const newCar = {
      ...payload,
      id: Date.now(),
      daily_rate: Number(payload.daily_rate),
      year: Number(payload.year),
      seats: Number(payload.seats),
      odometer: Number(payload.odometer),
      status: 'AVAILABLE',
    };
    mockDB.cars.unshift(newCar);
    return ok(newCar, 'Mobil baru berhasil didaftarkan.');
  },

  updateCarStatus: (id, status) => {
    const car = mockDB.cars.find((c) => c.id === Number(id));
    if (!car) return fail('Mobil tidak ditemukan.');
    if (car.status === 'RENTED' || car.status === 'INACTIVE') {
      return fail('Status mobil RENTED atau INACTIVE tidak dapat diubah secara manual (FR-CAR-05).');
    }
    car.status = status;
    return ok(car, `Status mobil diperbarui menjadi ${status}.`);
  },

  deactivateCar: (id) => {
    const hasActive = mockDB.bookings.some(
      (b) => b.car_id === Number(id) && ['PENDING', 'CONFIRMED', 'PICKED_UP'].includes(b.status)
    );
    if (hasActive) {
      return fail('Mobil memiliki booking aktif sehingga tidak dapat dinonaktifkan (FR-CAR-04).');
    }
    const car = mockDB.cars.find((c) => c.id === Number(id));
    if (car) car.status = 'INACTIVE';
    return ok(car, 'Mobil berhasil dinonaktifkan (INACTIVE).');
  },

  // GET & POST /api/v1/bookings
  getBookings: (user) => {
    if (user?.role === 'CUSTOMER') {
      return ok(mockDB.bookings.filter((b) => b.customer_id === user.id));
    }
    return ok([...mockDB.bookings]);
  },

  createBooking: (payload, user) => {
    // BR-09: Maksimal 2 booking aktif per Customer
    const activeCount = mockDB.bookings.filter(
      (b) => b.customer_id === user.id && ['PENDING', 'CONFIRMED', 'PICKED_UP'].includes(b.status)
    ).length;
    if (activeCount >= 2) {
      return fail('Anda sudah memiliki 2 booking aktif (BR-09). Selesaikan atau batalkan terlebih dahulu.');
    }

    const car = mockDB.cars.find((c) => c.id === Number(payload.car_id));
    if (!car || car.status !== 'AVAILABLE') {
      return fail('Mobil tidak tersedia untuk dipesan.');
    }

    // BR-08: Cek bentrok jadwal + jeda 2 jam sebelum dan sesudah
    const reqStart = new Date(payload.start_at).getTime() - 2 * 3600000;
    const reqEnd = new Date(payload.end_at).getTime() + 2 * 3600000;
    const conflict = mockDB.bookings.some((b) => {
      if (b.car_id !== car.id) return false;
      if (!['PENDING', 'CONFIRMED', 'PICKED_UP'].includes(b.status)) return false;
      const bStart = new Date(b.start_at).getTime();
      const bEnd = new Date(b.end_at).getTime();
      return reqStart < bEnd && reqEnd > bStart;
    });

    if (conflict) {
      return fail('Jadwal bentrok dengan pemesanan lain termasuk jeda persiapan 2 jam (BR-08 / HTTP 409).');
    }

    const duration = calculateRentalDuration(payload.start_at, payload.end_at);
    const totalRent = duration * car.daily_rate;
    const code = `BK-20261228-${String(Math.floor(1000 + Math.random() * 9000))}`;

    const newBooking = {
      id: Date.now(),
      booking_code: code,
      customer_id: user.id,
      customer_name: user.name,
      car_id: car.id,
      car_name: `${car.brand} ${car.model}`,
      plate_number: car.plate_number,
      start_at: payload.start_at,
      end_at: payload.end_at,
      duration_days: duration,
      daily_rate_snapshot: car.daily_rate,
      total_rent: totalRent,
      late_fee: 0,
      damage_fee: 0,
      fuel_fee: 0,
      cancellation_fee: 0,
      paid_amount: 0,
      refunded_amount: 0,
      status: 'PENDING',
      payment_status: 'UNPAID',
      notes: payload.notes || '',
      created_at: new Date().toISOString(),
    };

    mockDB.bookings.unshift(newBooking);
    mockDB.notifications.unshift({
      id: Date.now() + 1,
      role_target: 'ADMIN',
      message: `Booking baru ${code} (${newBooking.car_name}) menunggu konfirmasi Admin.`,
      created_at: new Date().toISOString(),
      read_at: null,
    });

    return ok(newBooking, `Booking ${code} berhasil dibuat dengan status PENDING.`);
  },

  decideBooking: (id, decision, reason = '') => {
    const b = mockDB.bookings.find((item) => item.id === Number(id));
    if (!b || b.status !== 'PENDING') {
      return fail('Hanya booking berstatus PENDING yang dapat diputuskan (FR-BKG-03).');
    }
    if (decision === 'REJECTED' && (!reason || reason.trim().length < 5)) {
      return fail('Alasan penolakan wajib diisi minimal 5 karakter (Subbab 3.5).');
    }
    b.status = decision;
    b.cancel_reason = reason;
    if (decision === 'REJECTED' && b.paid_amount > 0) {
      b.payment_status = 'REFUND_PENDING';
    }
    return ok(b, `Booking ${b.booking_code} berhasil diubah menjadi ${decision}.`);
  },

  cancelBooking: (id, reason, role) => {
    const b = mockDB.bookings.find((item) => item.id === Number(id));
    if (!b || !['PENDING', 'CONFIRMED'].includes(b.status)) {
      return fail('Booking ini tidak dapat dibatalkan.');
    }
    if (!reason || reason.trim().length < 5) {
      return fail('Alasan pembatalan wajib diisi 5–255 karakter.');
    }
    // BR-13: Customer hanya boleh membatalkan CONFIRMED paling lambat 24 jam sebelum mulai
    if (role === 'CUSTOMER' && b.status === 'CONFIRMED') {
      const hoursLeft = (new Date(b.start_at) - new Date()) / 3600000;
      if (hoursLeft < 24) {
        return fail('Pembatalan booking CONFIRMED oleh Customer maksimal 24 jam sebelum jadwal mulai (BR-13).');
      }
    }
    b.status = 'CANCELLED';
    b.cancel_reason = reason;
    if (b.paid_amount > 0) {
      b.payment_status = 'REFUND_PENDING';
    }
    return ok(b, `Booking ${b.booking_code} dibatalkan.`);
  },

  recordNoShow: (id) => {
    const b = mockDB.bookings.find((item) => item.id === Number(id));
    if (!b || b.status !== 'CONFIRMED') {
      return fail('No-show hanya berlaku untuk booking CONFIRMED.');
    }
    b.status = 'CANCELLED';
    b.cancel_reason = 'NO_SHOW';
    b.cancellation_fee = b.daily_rate_snapshot; // BR-14: biaya 1 tarif harian
    const netPaid = b.paid_amount - b.refunded_amount;
    if (netPaid > b.cancellation_fee) b.payment_status = 'REFUND_PENDING';
    else if (netPaid === b.cancellation_fee) b.payment_status = 'PAID';
    else if (netPaid > 0) b.payment_status = 'PARTIAL';
    else b.payment_status = 'UNPAID';

    return ok(b, `No-show dicatat untuk ${b.booking_code}. Biaya pembatalan 1 tarif harian diterapkan.`);
  },

  // POST /api/v1/bookings/{id}/payments
  recordPaymentOrRefund: (bookingId, { type, amount, method, reference }) => {
    const b = mockDB.bookings.find((item) => item.id === Number(bookingId));
    if (!b) return fail('Booking tidak ditemukan.');
    const nominal = Number(amount);
    if (nominal < 1) return fail('Nominal harus minimal Rp1.');
    if (method === 'TRANSFER' && !reference) {
      return fail('Nomor referensi wajib diisi untuk metode TRANSFER (FR-PAY-01).');
    }

    const totalBill =
      ['CANCELLED', 'REJECTED', 'EXPIRED'].includes(b.status)
        ? b.cancellation_fee
        : b.total_rent + b.late_fee + b.damage_fee + b.fuel_fee;

    const netPaid = b.paid_amount - b.refunded_amount;

    if (type === 'PAYMENT') {
      const remaining = totalBill - netPaid;
      if (nominal > remaining) {
        return fail('Nominal pembayaran melebihi sisa tagihan (FR-PAY-01).');
      }
      b.paid_amount += nominal;
    } else if (type === 'REFUND') {
      const excess = netPaid - totalBill;
      if (b.payment_status !== 'REFUND_PENDING' || nominal > excess) {
        return fail('Nominal refund melebihi kelebihan pembayaran (FR-PAY-02).');
      }
      b.refunded_amount += nominal;
    }

    const updatedNet = b.paid_amount - b.refunded_amount;
    if (totalBill === 0 && updatedNet === 0 && b.refunded_amount > 0) b.payment_status = 'REFUNDED';
    else if (updatedNet > totalBill) b.payment_status = 'REFUND_PENDING';
    else if (updatedNet === totalBill && totalBill > 0) b.payment_status = 'PAID';
    else if (updatedNet > 0 && updatedNet < totalBill) b.payment_status = 'PARTIAL';
    else b.payment_status = 'UNPAID';

    return ok(b, `${type === 'PAYMENT' ? 'Pembayaran' : 'Refund'} berhasil dicatat.`);
  },

  // POST /api/v1/bookings/{id}/pickup
  processPickup: (bookingId, { verified_ktp_sim, odometer, fuel_level, notes }) => {
    const b = mockDB.bookings.find((item) => item.id === Number(bookingId));
    if (!b) return fail('Booking tidak ditemukan.');
    const car = mockDB.cars.find((c) => c.id === b.car_id);

    // BR-11: Harus CONFIRMED, PAID, AVAILABLE, dan identitas diverifikasi fisik
    if (b.status !== 'CONFIRMED' || b.payment_status !== 'PAID' || car.status !== 'AVAILABLE') {
      return fail('Pickup ditolak: Booking harus CONFIRMED, pembayaran PAID, dan mobil AVAILABLE (BR-11).');
    }
    if (!verified_ktp_sim) {
      return fail('Verifikasi fisik KTP dan SIM A wajib dicentang (BR-11).');
    }
    if (Number(odometer) < car.odometer) {
      return fail(`Odometer awal tidak boleh lebih kecil dari odometer mobil saat ini (${car.odometer} km).`);
    }

    b.status = 'PICKED_UP';
    b.rental_code = `RT-20261228-${String(Math.floor(1000 + Math.random() * 9000))}`;
    b.pickup_odometer = Number(odometer);
    b.pickup_fuel = Number(fuel_level);
    b.pickup_notes = notes;
    car.status = 'RENTED';
    car.odometer = Number(odometer);

    return ok(b, `Serah terima berhasil. Nomor Transaksi: ${b.rental_code}`);
  },

  // POST /api/v1/rentals/{id}/return
  processReturn: (bookingId, { actual_return_at, odometer, fuel_level, damage_fee, fuel_fee, notes, next_car_status }) => {
    const b = mockDB.bookings.find((item) => item.id === Number(bookingId));
    if (!b || b.status !== 'PICKED_UP') {
      return fail('Transaksi sewa aktif (PICKED_UP) tidak ditemukan.');
    }
    const car = mockDB.cars.find((c) => c.id === b.car_id);
    if (Number(odometer) < (b.pickup_odometer || car.odometer)) {
      return fail('Odometer akhir tidak boleh kurang dari odometer pickup (FR-RTN-01).');
    }

    const dmg = Number(damage_fee) || 0;
    const fuel = Number(fuel_fee) || 0;
    if ((dmg > 0 || fuel > 0) && (!notes || notes.trim().length < 5)) {
      return fail('Catatan kondisi wajib diisi jika biaya kerusakan atau bahan bakar > Rp0 (BR-16).');
    }

    const lateFee = calculateLateFee(b.end_at, actual_return_at, b.daily_rate_snapshot);
    b.late_fee = lateFee;
    b.damage_fee = dmg;
    b.fuel_fee = fuel;
    b.status = 'COMPLETED';

    const totalBill = b.total_rent + lateFee + dmg + fuel;
    const netPaid = b.paid_amount - b.refunded_amount;
    b.payment_status = netPaid >= totalBill ? 'PAID' : 'PARTIAL';

    car.status = next_car_status || 'AVAILABLE';
    car.odometer = Number(odometer);

    return ok(b, 'Pengembalian kendaraan selesai diproses.');
  },

  // Users (Customer & Staff)
  getUsersByRole: (role) => ok(mockDB.users.filter((u) => u.role === role)),

  createStaff: (payload) => {
    if (mockDB.users.some((u) => u.email === payload.email)) {
      return fail('Email sudah terdaftar.');
    }
    const staff = {
      id: Date.now(),
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      role: 'STAFF',
      is_active: true,
    };
    mockDB.users.push(staff);
    return ok(staff, 'Akun Staff berhasil dibuat.');
  },

  toggleUserActive: (userId) => {
    const u = mockDB.users.find((item) => item.id === Number(userId));
    if (!u) return fail('Pengguna tidak ditemukan.');
    if (u.is_active && u.role === 'CUSTOMER') {
      const hasBooking = mockDB.bookings.some(
        (b) => b.customer_id === u.id && ['PENDING', 'CONFIRMED', 'PICKED_UP'].includes(b.status)
      );
      if (hasBooking) {
        return fail('Pelanggan dengan booking aktif tidak dapat dinonaktifkan (FR-USR-02).');
      }
    }
    u.is_active = !u.is_active;
    return ok(u, `Status akun ${u.name} diperbarui menjadi ${u.is_active ? 'AKTIF' : 'NONAKTIF'}.`);
  },

  resetUserPassword: (userId) => {
    const tempPass = Math.random().toString(36).slice(-12).toUpperCase();
    return ok({ temp_password: tempPass }, `Password sementara (12 karakter): ${tempPass}`);
  },

  // Dashboard & Reports
  getDashboardAdmin: () => {
    const availableCars = mockDB.cars.filter((c) => c.status === 'AVAILABLE').length;
    const pendingBookings = mockDB.bookings.filter((b) => b.status === 'PENDING').length;
    const activeRentals = mockDB.bookings.filter((b) => b.status === 'PICKED_UP').length;
    const refundPending = mockDB.bookings.filter((b) => b.payment_status === 'REFUND_PENDING').length;
    const monthlyRevenue = mockDB.bookings.reduce((acc, b) => acc + (b.paid_amount - b.refunded_amount), 0);

    return ok({
      availableCars,
      pendingBookings,
      activeRentals,
      lateOrRefund: `1 / ${refundPending}`,
      monthlyRevenue: 24500000 + monthlyRevenue,
      chart6Months: [
        { month: 'Jul', revenue: 14200000 },
        { month: 'Agu', revenue: 18500000 },
        { month: 'Sep', revenue: 16800000 },
        { month: 'Okt', revenue: 21400000 },
        { month: 'Nov', revenue: 19900000 },
        { month: 'Des', revenue: 24500000 + monthlyRevenue },
      ],
    });
  },

  // Notifications (FR-NTF-02)
  getNotifications: (role) => {
    const list = mockDB.notifications.filter((n) => n.role_target === role);
    const unreadCount = list.filter((n) => !n.read_at).length;
    return ok(list, 'Notifikasi dimuat.', { unread_count: unreadCount });
  },

  markNotificationRead: (id) => {
    const item = mockDB.notifications.find((n) => n.id === Number(id));
    if (item) item.read_at = new Date().toISOString();
    return ok(item);
  },

  markAllNotificationsRead: (role) => {
    mockDB.notifications.forEach((n) => {
      if (n.role_target === role && !n.read_at) {
        n.read_at = new Date().toISOString();
      }
    });
    return ok(null, 'Semua notifikasi ditandai sudah dibaca.');
  },
};