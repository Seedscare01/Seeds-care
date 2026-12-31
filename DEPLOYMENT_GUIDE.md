# Seeds Care — GitHub + GoDaddy Deployment Guide

This project is pre-configured with relative asset paths (`base: './'`), hash routing (`#/shop`, `#/admin`, `#/privacy`), GitHub Actions CI/CD, GoDaddy cPanel `.htaccess`, and Vercel config so it deploys cleanly anywhere with zero 404 errors.

---

## Option A: GitHub Pages + GoDaddy Domain (100% Free)

1. Push this project to a GitHub repository (`main` branch).
2. On GitHub, open **Settings → Pages**:
   - Under **Build and deployment → Source**, choose **GitHub Actions**.
   - GitHub will automatically run `.github/workflows/deploy.yml` and publish `dist/`.
3. Under **Settings → Pages → Custom domain**, enter your GoDaddy domain (e.g., `seedscare.in`) and save.
4. In **GoDaddy → My Products → DNS**, add these records:
   - **A Records** (Name: `@`):
     - `185.199.108.153`
     - `185.199.109.153`
     - `185.199.110.153`
     - `185.199.111.153`
   - **CNAME Record** (Name: `www`):
     - `<your-github-username>.github.io`
5. Back in GitHub **Settings → Pages**, tick **Enforce HTTPS** once DNS finishes propagating (10–30 minutes).

---

## Option B: GoDaddy Shared Hosting (cPanel `public_html`)

1. Run `npm install` and `npm run build` locally in VS Code.
2. Open the generated `dist/` folder — it already includes `.htaccess`, `index.html`, `assets/`, and `src/assets/images/`.
3. Upload all contents **inside** `dist/` directly into your GoDaddy cPanel `public_html/` folder.

---

## Option C: GitHub → Vercel → GoDaddy Domain (Fastest Free CDN)

1. Import your GitHub repository on [vercel.com](https://vercel.com) (private repos are free).
2. Click **Deploy** (uses `vercel.json` automatically).
3. In Vercel **Settings → Domains**, add your GoDaddy domain and set the GoDaddy DNS records Vercel provides (`A` `@` → `76.76.21.21`, `CNAME` `www` → `cname.vercel-dns.com`).

---

## Required Final Step: Allow Your Domain in Firebase Auth

So Google Sign-In and `#/admin` login work on your live domain:
1. Open [Firebase Console](https://console.firebase.google.com) → your project → **Authentication → Settings → Authorized domains**.
2. Click **Add domain** and add:
   - Your GoDaddy domain (e.g., `yourdomain.in` and `www.yourdomain.in`)
   - Your GitHub Pages domain (e.g., `<your-github-username>.github.io`), if using GitHub Pages.
