import { calculateRentalDuration } from './formatters';

/**
 * Validasi Input sesuai Subbab 3.5 & NFR-USE-02 (pesan bahasa Indonesia)
 */
export function validateRegistration(form) {
  const errors = {};

  if (!form.name || form.name.trim().length < 3 || form.name.trim().length > 100) {
    errors.name = 'Nama wajib diisi antara 3 hingga 100 karakter.';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!form.email || !emailRegex.test(form.email) || form.email.length > 150) {
    errors.email = 'Format email tidak valid atau melebihi 150 karakter.';
  }

  const passRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,72}$/;
  if (!form.password || !passRegex.test(form.password)) {
    errors.password = 'Password harus 8–72 karakter dan memuat kombinasi huruf serta angka.';
  }

  if (form.password !== form.password_confirmation) {
    errors.password_confirmation = 'Konfirmasi password tidak cocok.';
  }

  const phoneRegex = /^(0|\+62)\d{8,13}$/;
  if (!form.phone || !phoneRegex.test(form.phone)) {
    errors.phone = 'Nomor telepon harus 10–15 digit dan diawali 0 atau +62.';
  }

  if (!/^\d{16}$/.test(form.nik || '')) {
    errors.nik = 'NIK harus terdiri dari tepat 16 digit angka.';
  }

  if (!/^\d{12,16}$/.test(form.sim_number || '')) {
    errors.sim_number = 'Nomor SIM A harus terdiri dari 12–16 digit angka.';
  }

  if (!form.birth_date) {
    errors.birth_date = 'Tanggal lahir wajib diisi.';
  } else {
    const birth = new Date(form.birth_date);
    const ageDiff = Date.now() - birth.getTime();
    const ageDate = new Date(ageDiff);
    const age = Math.abs(ageDate.getUTCFullYear() - 1970);
    if (age < 21) {
      errors.birth_date = 'Sesuai BR-02, penyewa harus berusia minimal 21 tahun.';
    }
  }

  if (!form.sim_expiry) {
    errors.sim_expiry = 'Masa berlaku SIM A wajib diisi.';
  }

  if (!form.address || form.address.trim().length < 10 || form.address.trim().length > 255) {
    errors.address = 'Alamat wajib diisi antara 10 hingga 255 karakter.';
  }

  return errors;
}

/**
 * Validasi Form Booking sesuai BR-02, BR-03, BR-04, BR-05, BR-06
 */
export function validateBookingForm({ start_at, end_at, agreed, user }) {
  const errors = {};
  if (!start_at || !end_at) {
    errors.schedule = 'Jadwal mulai dan jadwal selesai wajib diisi.';
    return errors;
  }

  const start = new Date(start_at);
  const end = new Date(end_at);
  const now = new Date();

  if (end <= start) {
    errors.schedule = 'Jadwal selesai harus setelah jadwal mulai.';
    return errors;
  }

  // BR-04: Minimal 2 jam dan maksimal 90 hari dari waktu booking dibuat
  const diffFromNowHours = (start - now) / (1000 * 60 * 60);
  const diffFromNowDays = diffFromNowHours / 24;
  if (diffFromNowHours < 2) {
    errors.schedule = 'Jadwal mulai minimal 2 jam dari waktu pemesanan (BR-04).';
  } else if (diffFromNowDays > 90) {
    errors.schedule = 'Jadwal mulai maksimal 90 hari ke depan (BR-04).';
  }

  // BR-05: Jam pengambilan & pengembalian pada pukul 08.00 - 20.00 WIB
  const startHour = start.getHours();
  const endHour = end.getHours();
  if (startHour < 8 || startHour > 20 || (startHour === 20 && start.getMinutes() > 0)) {
    errors.schedule = 'Jam pengambilan hanya beroperasi pukul 08.00–20.00 WIB (BR-05).';
  }
  if (endHour < 8 || endHour > 20 || (endHour === 20 && end.getMinutes() > 0)) {
    errors.schedule = 'Jam pengembalian hanya beroperasi pukul 08.00–20.00 WIB (BR-05).';
  }

  // BR-06: Durasi minimal 1 hari dan maksimal 30 hari
  const duration = calculateRentalDuration(start_at, end_at);
  if (duration < 1 || duration > 30) {
    errors.schedule = 'Durasi sewa minimal 1 hari dan maksimal 30 hari (BR-06).';
  }

  // BR-03: Masa berlaku SIM A mencakup seluruh periode sewa
  if (user?.sim_expiry) {
    const simExp = new Date(user.sim_expiry);
    if (simExp < end) {
      errors.sim = 'Masa berlaku SIM A Anda habis sebelum jadwal pengembalian selesai (BR-03).';
    }
  }

  if (!agreed) {
    errors.agreed = 'Anda wajib menyetujui syarat dan ketentuan sewa.';
  }

  return errors;
}

/**
 * Validasi Form Mobil sesuai Subbab 3.5
 */
export function validateCarForm(car, file) {
  const errors = {};
  const maxYear = new Date().getFullYear() + 1;

  if (!car.plate_number || car.plate_number.trim().length < 4) {
    errors.plate_number = 'Nomor polisi wajib diisi (unik, BR-01).';
  }
  if (!car.brand || !car.model) {
    errors.brand = 'Merek dan model mobil wajib diisi.';
  }
  if (!car.year || Number(car.year) < 2000 || Number(car.year) > maxYear) {
    errors.year = `Tahun mobil harus antara 2000 sampai ${maxYear}.`;
  }
  if (!car.seats || Number(car.seats) < 2 || Number(car.seats) > 16) {
    errors.seats = 'Kapasitas kursi harus antara 2 hingga 16.';
  }
  if (!car.daily_rate || Number(car.daily_rate) <= 0 || !Number.isInteger(Number(car.daily_rate))) {
    errors.daily_rate = 'Tarif harian harus bilangan bulat rupiah lebih dari 0.';
  }
  if (car.odometer === '' || Number(car.odometer) < 0) {
    errors.odometer = 'Odometer harus bilangan bulat ≥ 0.';
  }
  if (file) {
    const validTypes = ['image/jpeg', 'image/png'];
    if (!validTypes.includes(file.type)) {
      errors.photo = 'Format foto mobil harus JPG atau PNG.';
    } else if (file.size > 2 * 1024 * 1024) {
      errors.photo = 'Ukuran foto mobil maksimal 2 MB.';
    }
  }

  return errors;
}