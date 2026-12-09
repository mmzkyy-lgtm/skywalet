
const KEY = "skywallet_data";
const KATEGORI = ["Makan & Minum", "Transport", "Kuliah", "Hiburan", "Belanja", "Uang Saku", "Freelance", "Lainnya"];

let idEdit = null;

const sidebar = document.querySelector("#sidebar");
const form = document.querySelector("#form-transaksi");
const inJudul = document.querySelector("#judul");
const inJenis = document.querySelector("#jenis");
const inNominal = document.querySelector("#nominal");
const inKategori = document.querySelector("#kategori");
const inTanggal = document.querySelector("#tanggal");
const inCatatan = document.querySelector("#catatan");
const cari = document.querySelector("#cari");
const filterJenis = document.querySelector("#filter-jenis");
const filterKategori = document.querySelector("#filter-kategori");
const urutan = document.querySelector("#urutan");

function ambilData() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch (e) {
    return [];
  }
}

function simpanData(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
  perbaruiSaldo();
}

function perbaruiSaldo() {
  const saldo = ambilData().reduce((total, t) => (t.jenis === "masuk" ? total + t.nominal : total - t.nominal), 0);
  document.querySelector("#saldo-sidebar").textContent = rupiah(saldo);
}

function esc(teks) {
  const div = document.createElement("div");
  div.textContent = teks;
  return div.innerHTML;
}

function rupiah(angka) {
  return "Rp " + Number(angka).toLocaleString("id-ID");
}

function formatTanggal(tgl) {
  return new Date(tgl + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function tanggalHariIni(mundur = 0) {
  const d = new Date();
  d.setDate(d.getDate() - mundur);
  return d.toISOString().slice(0, 10);
}

let timerToast;
function toast(pesan) {
  const el = document.querySelector("#toast");
  el.textContent = pesan;
  el.hidden = false;
  clearTimeout(timerToast);
  timerToast = setTimeout(() => { el.hidden = true; }, 2500);
}

function barisHTML(t, denganAksi) {
  const tanda = t.jenis === "masuk" ? "+" : "-";
  const panah = t.jenis === "masuk" ? "&darr;" : "&uarr;";
  const aksi = denganAksi
    ? `<div class="aksi">
         <button class="btn kecil ghost" data-edit="${t.id}" type="button">Edit</button>
         <button class="btn kecil bahaya" data-hapus="${t.id}" type="button">Hapus</button>
       </div>`
    : "";
  return `
    <div class="item">
      <div class="ikon ${t.jenis}">${panah}</div>
      <div class="isi">
        <strong>${esc(t.judul)}</strong>
        <small>${esc(t.kategori)} - ${formatTanggal(t.tanggal)}${t.catatan ? " - " + esc(t.catatan) : ""}</small>
      </div>
      <div class="nominal ${t.jenis}">${tanda}${rupiah(t.nominal)}</div>
      ${aksi}
    </div>`;
}

function kosongHTML(pesan) {
  return `<div class="empty"><p>${pesan}</p>
    <button class="btn" data-view-ke="tambah" type="button">Tambah transaksi</button>
    <button class="btn ghost" data-contoh="1" type="button">Isi data contoh</button></div>`;
}

function tampilView(nama) {
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("aktif", v.id === "view-" + nama));
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("aktif", b.dataset.view === nama));
  sidebar.classList.remove("buka");
  window.scrollTo(0, 0);
  if (nama === "dashboard") renderDashboard();
  if (nama === "transaksi") renderDaftar();
}

document.querySelector("#menu").addEventListener("click", (e) => {
  const tombol = e.target.closest("[data-view]");
  if (!tombol) return;
  if (tombol.dataset.view === "tambah") keluarModeEdit();
  tampilView(tombol.dataset.view);
});

document.querySelector("#btn-menu").addEventListener("click", () => sidebar.classList.toggle("buka"));

function renderDashboard() {
  const data = ambilData();
  const masuk = data.filter((t) => t.jenis === "masuk").reduce((total, t) => total + t.nominal, 0);
  const keluar = data.filter((t) => t.jenis === "keluar").reduce((total, t) => total + t.nominal, 0);

  document.querySelector("#salam").textContent = "Halo, Maulana! Ini ringkasan uang sakumu.";
  document.querySelector("#stat-saldo").textContent = rupiah(masuk - keluar);
  document.querySelector("#stat-masuk").textContent = rupiah(masuk);
  document.querySelector("#stat-keluar").textContent = rupiah(keluar);
  document.querySelector("#stat-jumlah").textContent = data.length;

  const perKategori = {};
  data.filter((t) => t.jenis === "keluar").forEach((t) => {
    perKategori[t.kategori] = (perKategori[t.kategori] || 0) + t.nominal;
  });
  const urut = Object.entries(perKategori).sort((a, b) => b[1] - a[1]);
  const terbesar = urut.length ? urut[0][1] : 1;

  document.querySelector("#bar-kategori").innerHTML = urut.length
    ? urut.map(([nama, total]) => `
        <div class="bar-baris">
          <div class="bar-label"><span>${esc(nama)}</span><span>${rupiah(total)}</span></div>
          <div class="bar-jalur"><div class="bar-isi" style="width:${(total / terbesar) * 100}%"></div></div>
        </div>`).join("")
    : '<p class="empty">Belum ada pengeluaran.</p>';

  const terbaru = [...data].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id - a.id).slice(0, 5);
  document.querySelector("#terbaru").innerHTML = terbaru.length
    ? terbaru.map((t) => barisHTML(t, false)).join("")
    : kosongHTML("Belum ada transaksi. Mulai catat yuk!");
}

function renderDaftar() {
  const semua = ambilData();
  const kata = cari.value.trim().toLowerCase();

  const hasil = semua.filter((t) =>
    t.judul.toLowerCase().includes(kata) &&
    (filterJenis.value === "" || t.jenis === filterJenis.value) &&
    (filterKategori.value === "" || t.kategori === filterKategori.value)
  );

  hasil.sort((a, b) => {
    if (urutan.value === "lama") return a.tanggal.localeCompare(b.tanggal);
    if (urutan.value === "besar") return b.nominal - a.nominal;
    if (urutan.value === "kecil") return a.nominal - b.nominal;
    return b.tanggal.localeCompare(a.tanggal) || b.id - a.id;
  });

  const wadah = document.querySelector("#daftar");
  if (semua.length === 0) wadah.innerHTML = kosongHTML("Belum ada transaksi tersimpan.");
  else if (hasil.length === 0) wadah.innerHTML = '<p class="empty">Nggak ada transaksi yang cocok sama pencarianmu.</p>';
  else wadah.innerHTML = hasil.map((t) => barisHTML(t, true)).join("");
}

[cari, filterJenis, filterKategori, urutan].forEach((el) => {
  el.addEventListener(el === cari ? "input" : "change", renderDaftar);
});

function setError(input, idError, pesan) {
  document.querySelector(idError).textContent = pesan;
  input.classList.toggle("invalid", pesan !== "");
}

function bersihkanError() {
  setError(inJudul, "#err-judul", "");
  setError(inNominal, "#err-nominal", "");
  setError(inTanggal, "#err-tanggal", "");
}

function keluarModeEdit() {
  idEdit = null;
  form.reset();
  inTanggal.value = tanggalHariIni();
  bersihkanError();
  document.querySelector("#judul-form").textContent = "Tambah Transaksi";
  document.querySelector("#btn-simpan").textContent = "Simpan";
}

form.addEventListener("reset", () => {
  bersihkanError();
  setTimeout(() => { inTanggal.value = tanggalHariIni(); }, 0);
});

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const nominal = Number(inNominal.value);
  setError(inJudul, "#err-judul", inJudul.value.trim() === "" ? "Judulnya jangan kosong dong." : "");
  setError(inNominal, "#err-nominal", nominal > 0 ? "" : "Nominal harus lebih dari 0.");
  setError(inTanggal, "#err-tanggal", inTanggal.value === "" ? "Pilih tanggalnya dulu ya." : "");
  if (inJudul.value.trim() === "" || nominal <= 0 || inTanggal.value === "") return;

  const isi = {
    judul: inJudul.value.trim(),
    jenis: inJenis.value,
    nominal: nominal,
    kategori: inKategori.value,
    tanggal: inTanggal.value,
    catatan: inCatatan.value.trim()
  };

  const data = ambilData();
  if (idEdit !== null) {
    const i = data.findIndex((t) => t.id === idEdit);
    data[i] = { ...data[i], ...isi };
    toast("Transaksi berhasil diperbarui");
  } else {
    data.push({ id: Date.now(), ...isi });
    toast("Transaksi berhasil disimpan");
  }
  simpanData(data);
  keluarModeEdit();
  tampilView("transaksi");
});

document.addEventListener("click", (e) => {
  const edit = e.target.closest("[data-edit]");
  const hapus = e.target.closest("[data-hapus]");
  const ke = e.target.closest("[data-view-ke]");

  if (edit) {
    const t = ambilData().find((x) => x.id === Number(edit.dataset.edit));
    if (!t) return;
    idEdit = t.id;
    inJudul.value = t.judul;
    inJenis.value = t.jenis;
    inNominal.value = t.nominal;
    inKategori.value = t.kategori;
    inTanggal.value = t.tanggal;
    inCatatan.value = t.catatan;
    bersihkanError();
    document.querySelector("#judul-form").textContent = "Edit Transaksi";
    document.querySelector("#btn-simpan").textContent = "Perbarui";
    tampilView("tambah");
  } else if (hapus) {
    if (confirm("Yakin mau hapus transaksi ini?")) {
      simpanData(ambilData().filter((x) => x.id !== Number(hapus.dataset.hapus)));
      toast("Transaksi dihapus");
      renderDaftar();
    }
  } else if (ke) {
    keluarModeEdit();
    tampilView(ke.dataset.viewKe);
  } else if (e.target.closest("[data-contoh]")) {
    isiContoh();
  }
});

function isiContoh() {
  const contoh = [
    ["Uang saku bulanan", "masuk", 1500000, "Uang Saku", 6],
    ["Freelance desain poster", "masuk", 350000, "Freelance", 4],
    ["Makan siang kantin", "keluar", 18000, "Makan & Minum", 3],
    ["Fotokopi modul", "keluar", 25000, "Kuliah", 3],
    ["Ojek online ke kampus", "keluar", 22000, "Transport", 2],
    ["Nonton bareng teman", "keluar", 50000, "Hiburan", 1],
    ["Kuota internet", "keluar", 75000, "Lainnya", 0]
  ];
  const data = contoh.map(([judul, jenis, nominal, kategori, mundur], i) => ({
    id: Date.now() + i, judul, jenis, nominal, kategori, tanggal: tanggalHariIni(mundur), catatan: ""
  }));
  simpanData([...ambilData(), ...data]);
  toast("Data contoh ditambahkan");
  tampilView(document.querySelector("#view-transaksi.aktif") ? "transaksi" : "dashboard");
}

document.querySelector("#btn-hapus-semua").addEventListener("click", () => {
  if (confirm("Hapus SEMUA transaksi? Ini nggak bisa dibalikin.")) {
    localStorage.removeItem(KEY);
    perbaruiSaldo();
    toast("Semua data dihapus");
  }
});

document.addEventListener("DOMContentLoaded", () => {
  KATEGORI.forEach((k) => {
    inKategori.innerHTML += `<option value="${k}">${k}</option>`;
    filterKategori.innerHTML += `<option value="${k}">${k}</option>`;
  });
  inTanggal.value = tanggalHariIni();
  perbaruiSaldo();
  renderDashboard();
});
