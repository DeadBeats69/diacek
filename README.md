# DiaCek

Prototipe aplikasi web akademik Data Mining / Machine Learning untuk skrining indikator kesehatan diabetes berbasis **Decision Tree Classifier** pada dataset **BRFSS 2015** (`diabetes_binary_health_indicators_BRFSS2015.csv`).

> **Peringatan Penting:** Aplikasi ini adalah prototipe akademik, **bukan** alat diagnosis medis, **bukan** alat prediksi kejadian diabetes di masa depan, dan **bukan** pengganti konsultasi dokter atau pemeriksaan laboratorium.

---

## Arsitektur & Teknologi

- **ML Pipeline (`ml/`):** Python, pandas, scikit-learn (`DecisionTreeClassifier(max_depth=5, class_weight="balanced", random_state=42)`), Joblib
  - **Model Full:** 21 indikator
  - **Model Quick:** 5 indikator (`HighBP`, `GenHlth`, `BMI`, `Age`, `HighChol`)
- **Backend (`backend/`):** FastAPI, Pydantic, SQLAlchemy, Alembic, PyJWT, Argon2 (`pwdlib`), PostgreSQL / SQLite dev fallback
- **Frontend (`frontend/`):** React 18, TypeScript, Vite, Tailwind CSS v4, React Router, Recharts, Lucide React

---

## Menjalankan Secara Lokal (Step-by-Step)

Panduan ini menggunakan Windows PowerShell. Semua perintah dijalankan dari folder root proyek, kecuali jika disebutkan lain.

### 1. Prasyarat

Pastikan aplikasi berikut sudah terpasang:

- **Git**
- **Python 3.11 atau lebih baru** (disarankan Python 3.11–3.14)
- **Node.js LTS** dan **npm**
- *(Opsional)* **PostgreSQL 16+** jika tidak ingin menggunakan SQLite

Periksa versi dengan:

```powershell
git --version
python --version
node --version
npm --version
```

> Artefak model (`decision_tree_full.joblib`, `decision_tree_quick.joblib`, dan `model_metadata.json`) sudah tersedia di `backend/app/ml/artifacts/`. Anda tidak perlu melatih model untuk menjalankan aplikasi.

### 2. Clone Repository

```powershell
git clone https://github.com/DeadBeats69/diabetes-risk-screening-system.git
cd diabetes-risk-screening-system
```

Pastikan struktur berikut tersedia:

```text
backend/
frontend/
docker-compose.yml
README.md
```

### 3. Konfigurasi `.env` Backend

Backend membaca konfigurasi dari `backend/.env`. File ini tidak disertakan ke Git karena dapat berisi kredensial.

#### Opsi A: SQLite (paling mudah)

Tidak perlu membuat `.env` jika Anda hanya ingin menjalankan aplikasi secara lokal. Backend otomatis menggunakan SQLite pada:

```text
backend/diabetes_screening.db
```

Database SQLite akan dibuat otomatis saat backend pertama kali dijalankan.

Jika ingin membuat `.env` secara eksplisit untuk SQLite, buat file `backend/.env` dengan isi berikut:

```env
APP_ENV=development
APP_SECRET_KEY=ganti_dengan_string_acak_yang_panjang
ACCESS_TOKEN_EXPIRE_MINUTES=480
DATABASE_URL=sqlite:///diabetes_screening.db
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
DEFAULT_ADMIN_EMAIL=admin@screening-demo.org
DEFAULT_ADMIN_PASSWORD=Admin123!ChangeMe
DEFAULT_STAFF_EMAIL=staff@screening-demo.org
DEFAULT_STAFF_PASSWORD=Staff123!ChangeMe
```

Untuk membuat file tersebut dari PowerShell:

```powershell
@'
APP_ENV=development
APP_SECRET_KEY=ganti_dengan_string_acak_yang_panjang
ACCESS_TOKEN_EXPIRE_MINUTES=480
DATABASE_URL=sqlite:///diabetes_screening.db
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
DEFAULT_ADMIN_EMAIL=admin@screening-demo.org
DEFAULT_ADMIN_PASSWORD=Admin123!ChangeMe
DEFAULT_STAFF_EMAIL=staff@screening-demo.org
DEFAULT_STAFF_PASSWORD=Staff123!ChangeMe
'@ | Set-Content -Encoding utf8 backend\.env
```

#### Opsi B: PostgreSQL

1. Buat database bernama `diabetes_screening` di PostgreSQL.
2. Salin contoh konfigurasi:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```

3. Buka `backend/.env` dan ubah minimal:

   ```env
   APP_SECRET_KEY=ganti_dengan_string_acak_yang_panjang
   DATABASE_URL=postgresql+psycopg://postgres:PASSWORD_ANDA@localhost:5432/diabetes_screening
   ```

4. Pastikan `PASSWORD_ANDA` diganti dengan kata sandi PostgreSQL Anda.

#### Penjelasan Variabel

| Variabel | Fungsi |
|---|---|
| `APP_ENV` | Nama environment aplikasi, biasanya `development` untuk lokal. |
| `APP_SECRET_KEY` | Kunci untuk menandatangani token login. Gunakan nilai acak yang panjang dan jangan bagikan. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Masa berlaku token login dalam menit. |
| `DATABASE_URL` | Koneksi SQLite atau PostgreSQL. |
| `CORS_ORIGINS` | Alamat frontend yang boleh mengakses backend, dipisahkan dengan koma. |
| `DEFAULT_ADMIN_EMAIL` | Email akun admin yang dibuat otomatis pertama kali. |
| `DEFAULT_ADMIN_PASSWORD` | Kata sandi akun admin awal. |
| `DEFAULT_STAFF_EMAIL` | Email akun staff yang dibuat otomatis pertama kali. |
| `DEFAULT_STAFF_PASSWORD` | Kata sandi akun staff awal. |

> Jangan gunakan kata sandi demo untuk deployment publik. Ganti seluruh nilai kredensial sebelum mempublikasikan aplikasi.

### 4. Setup dan Jalankan Backend

Buka **Terminal 1** di folder root proyek:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

Jika Anda memakai database lama dari versi sebelumnya, jalankan migrasi setelah setup virtual environment dan sebelum memulai backend:

```powershell
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head
```

Migrasi ini mengubah `id` pasien menjadi integer auto-increment dan membuat `patient_code` dengan format `PT-000001`.

Jika PowerShell memblokir `Activate.ps1` karena execution policy, gunakan Python dari virtual environment secara langsung:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Biarkan terminal ini tetap berjalan. Backend berhasil jika:

- API tersedia di `http://127.0.0.1:8000`
- Dokumentasi Swagger tersedia di `http://127.0.0.1:8000/docs`
- Endpoint kesehatan tersedia di `http://127.0.0.1:8000/api/v1/health`

Saat pertama kali dijalankan, backend akan membuat tabel database, memuat model ML, dan membuat akun admin/staff sesuai konfigurasi `.env`.

Pada environment `development`, backend juga menambahkan 20 pasien demo anonim beserta hasil skrining Full dari 20 baris pertama dataset BRFSS 2015 yang telah dibersihkan. Data ini hanya dibuat sekali dan tidak akan diduplikasi jika backend dijalankan ulang.

### 5. Setup dan Jalankan Frontend

Buka **Terminal 2** baru di folder root proyek:

```powershell
cd frontend
npm ci
npm run dev
```

Biarkan terminal ini tetap berjalan, lalu buka `http://localhost:5173`.

Frontend menggunakan proxy Vite untuk meneruskan request `/api` ke backend di `http://127.0.0.1:8000`, sehingga tidak diperlukan konfigurasi URL API tambahan.

### 6. Login Akun Demo

Jika Anda menggunakan nilai default pada `.env`, akun berikut dibuat otomatis saat backend pertama kali dijalankan:

| Peran | Email | Kata sandi |
|---|---|---|
| **Admin** | `admin@screening-demo.org` | `Admin123!ChangeMe` |
| **Staff** | `staff@screening-demo.org` | `Staff123!ChangeMe` |

Pilih **Login Petugas** di pojok kanan atas aplikasi untuk membuka dashboard, pasien, riwayat skrining, dan informasi model.

> Akun hanya dibuat jika email tersebut belum ada di database. Mengubah nilai `DEFAULT_*` pada `.env` setelah akun dibuat tidak akan mengganti kata sandi akun lama.

### 7. Hentikan Aplikasi

Tekan `Ctrl+C` pada Terminal 1 dan Terminal 2. Database SQLite dan data yang sudah tersimpan tidak akan dihapus.

---

## (Opsional) Melatih Ulang Model ML dari Dataset CSV

Jika Anda ingin mereproduksi training model dari awal:

1. Letakkan dataset CSV BRFSS 2015 di `data/raw/diabetes_binary_health_indicators_BRFSS2015.csv` (pemisah `;`).
2. Pastikan environment Python di `backend\.venv` sudah ter-install (`requirements.txt`).
3. Jalankan dari root folder proyek:
   ```powershell
   backend\.venv\Scripts\python.exe ml\train_models.py
   backend\.venv\Scripts\python.exe ml\evaluate_models.py
   ```
   Artefak model akan diperbarui di `backend/app/ml/artifacts/` dan ringkasan evaluasi di `docs/MODEL_EVALUATION.json`.

---

## Pengujian

```powershell
# Backend
cd backend
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m pytest -v tests

# Frontend
cd ..\frontend
npm run build
```

---

## Menjalankan dengan Docker Compose (PostgreSQL + Backend + Frontend)

Metode ini menjalankan PostgreSQL, backend, dan frontend dalam container. Konfigurasi Docker sudah tersedia di `docker-compose.yml`; file `backend/.env` **tidak dipakai** oleh layanan Docker karena nilai environment ditetapkan langsung di Compose.

1. Pastikan Docker Desktop sudah berjalan.
2. Jalankan dari folder root:

```powershell
docker compose up --build
```

3. Buka:
   - Aplikasi: `http://localhost:5173`
   - API: `http://localhost:8000`
   - Swagger: `http://localhost:8000/docs`

Untuk menghentikan dan menghapus container:

```powershell
docker compose down
```

Untuk menghentikan container sekaligus menghapus data PostgreSQL:

```powershell
docker compose down -v
```

> `docker compose down -v` akan menghapus volume database `pgdata`; gunakan hanya jika Anda ingin menghapus seluruh data lokal.

---

## Troubleshooting

### Backend tidak dapat terhubung ke database

- Untuk SQLite, pastikan `DATABASE_URL=sqlite:///diabetes_screening.db`.
- Untuk PostgreSQL, pastikan PostgreSQL berjalan, database `diabetes_screening` sudah dibuat, dan kata sandi pada `DATABASE_URL` benar.
- Setelah mengubah `.env`, hentikan backend dengan `Ctrl+C` lalu jalankan ulang agar konfigurasi dibaca kembali.

### Port sudah digunakan

Jika port `8000` atau `5173` sudah dipakai aplikasi lain:

- Hentikan proses yang menggunakan port tersebut, atau
- Jalankan backend dengan port lain dan ubah target proxy `frontend/vite.config.ts` secara sesuai.

### `Activate.ps1` tidak dapat dijalankan

Gunakan perintah `.venv\Scripts\python.exe` secara langsung seperti pada opsi tanpa aktivasi di langkah backend.

### Frontend tidak dapat memanggil API

- Pastikan backend berjalan di `http://127.0.0.1:8000`.
- Buka `http://127.0.0.1:8000/api/v1/health`.
- Pastikan `CORS_ORIGINS` memuat `http://localhost:5173` atau `http://127.0.0.1:5173`.
- Jalankan ulang frontend setelah mengubah `vite.config.ts`.

---

## Hosting di Vercel (Frontend + Backend)

Proyek ini sudah dikonfigurasi untuk deployment di **Vercel** (baik **1 project monorepo** maupun **2 project terpisah**).

> **Penting tentang Database di Vercel:** Filesystem Vercel Serverless bersifat *ephemeral* (sementara). Untuk production di Vercel, gunakan database **PostgreSQL** eksternal (misalnya **Neon**, **Supabase**, atau **Vercel Postgres**) dan isi `DATABASE_URL` di Environment Variables Vercel.

### Opsi A — Deploy 1 Project Monorepo di Vercel (Disarankan)

Dengan 1 project, frontend React dan backend FastAPI (`/api/*`) berada pada domain yang sama sehingga tidak ada masalah CORS.

1. Import repository GitHub ke Vercel dengan **Root Directory = `.`** (biarkan kosong/root).
2. Vercel otomatis membaca [vercel.json](vercel.json), [requirements.txt](requirements.txt), dan [api/index.py](api/index.py).
3. Tambahkan **Environment Variables** berikut di **Project Settings → Environment Variables**:
   - `APP_ENV`: `production`
   - `APP_SECRET_KEY`: *string acak panjang yang aman*
   - `DATABASE_URL`: `postgresql+psycopg://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require` *(format `postgres://` atau `postgresql://` juga otomatis dikonversi ke `postgresql+psycopg://`)*
   - `CORS_ORIGINS`: `https://nama-project-anda.vercel.app`
   - *(Opsional)* `DEFAULT_ADMIN_EMAIL`, `DEFAULT_ADMIN_PASSWORD`, `DEFAULT_STAFF_EMAIL`, `DEFAULT_STAFF_PASSWORD`
4. Klik **Deploy**.

### Opsi B — Deploy Terpisah (Frontend & Backend Sendiri-Sendiri)

1. **Project Backend:**
   - **Root Directory:** `backend`
   - Vercel membaca `backend/vercel.json` dan `backend/api/index.py`.
   - Set Environment Variables (`APP_ENV`, `APP_SECRET_KEY`, `DATABASE_URL`, `CORS_ORIGINS=https://url-frontend-anda.vercel.app`).
2. **Project Frontend:**
   - **Root Directory:** `frontend`
   - Vercel membaca `frontend/vercel.json`.
   - Set Environment Variable: `VITE_API_BASE_URL=https://url-backend-anda.vercel.app/api/v1`.
