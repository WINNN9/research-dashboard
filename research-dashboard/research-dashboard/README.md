# Research Dashboard — Deploy ke Vercel

## Setup (5 menit)

### 1. Push ke GitHub
```bash
cd research-dashboard
git init
git add .
git commit -m "init research dashboard"
git branch -M main
git remote add origin https://github.com/WINNN9/research-dashboard.git
git push -u origin main
```

### 2. Deploy ke Vercel
1. [vercel.com](https://vercel.com) → New Project → Import repo
2. Framework: **Next.js** (auto-detected)
3. **Environment Variables:**
   - Key: `NVIDIA_API_KEY`
   - Value: API key lo dari [build.nvidia.com](https://build.nvidia.com)
4. Deploy

### 3. Done!

## Features
- **Research AI** → ketik nama project + Enter → AI analyze → Import ke tracker
- **Quick Add** → tambah project manual, isi detail di panel
- **Point System** → auto-hitung 6 kriteria, rekomen YES jika ≥7 poin
- **Filter** → by sector, status, rekomen
- Data tersimpan di **localStorage** browser

## NVIDIA API
- Gratis 1000 credits saat signup
- Model: meta/llama-3.3-70b-instruct
- Daftar di: [build.nvidia.com](https://build.nvidia.com)
