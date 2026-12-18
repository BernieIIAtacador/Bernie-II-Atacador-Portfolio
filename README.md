# Bernie Atacador — portfolio

A static portfolio site with a private, password-protected admin page for adding new work.
Hosted on Vercel; uploaded files are stored in Vercel Blob.

## How it works

| Path | What it is | Who can use it |
|---|---|---|
| `/` | The portfolio (`index.html`) | Everyone |
| `/admin` | Upload and delete work (`admin/index.html`) | Only someone with the admin password |
| `/api/login` | Signs in and out (password → signed, HttpOnly cookie, 7 days) | — |
| `/api/upload` | Gives a short-lived upload token, signed-in admin only | — |
| `/api/items` | GET: list of uploaded pieces (public). POST/DELETE: admin only | — |

- The password is **never in the code**. It lives in Vercel as the `ADMIN_PASSWORD` environment variable.
- Each uploaded piece is saved as `items/<time>-<id>.json` in Blob, and its file goes under `media/<section>/`.
- Sections you can upload to: `ai`, `video`, `ads`, `pubmats`, `salinaw`, `lupad`, `bnw`, `more`.

## Deploy to Vercel (first time)

### 1. Put the project on GitHub
1. Create a free account at github.com and make a new repository (for example `portfolio`). Leave it empty.
2. In this `portfolio` folder, run:
   ```powershell
   git init
   git add .
   git commit -m "Portfolio site with admin uploads"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/portfolio.git
   git push -u origin main
   ```

### 2. Import it into Vercel
1. Sign in at vercel.com with your GitHub account.
2. **Add New… → Project**, pick the `portfolio` repository, and click **Deploy**. No build settings are needed (Framework preset: Other).

### 3. Create the Blob store
1. In the project, open **Storage → Create Database → Blob**.
2. Choose **Public** access, give it a name, and **connect it to this project**.
   This automatically adds the `BLOB_READ_WRITE_TOKEN` variable.

### 4. Set your admin password
1. Open **Settings → Environment Variables** and add:
   - `ADMIN_PASSWORD`: a strong password only you know, 12+ characters. Don't reuse your email or Facebook password.
   - `SESSION_SECRET`: any long random string (mash the keyboard for about 40 characters).
2. Go to **Deployments**, open the latest one, and click **Redeploy** so the new variables take effect.

### 5. Use it
- Your site: `https://<your-project>.vercel.app`
- Your admin page: `https://<your-project>.vercel.app/admin`. Sign in, pick a section, add a caption, choose a file and click **Upload**.
- New pieces show on the site within about 10 seconds. Delete them from the same page.

## Later changes to the design
Edit the files, then run `git add . && git commit -m "..." && git push`. Vercel redeploys automatically.

## Local testing (optional)
`node test/server.mjs`, then open http://localhost:4321 and http://localhost:4321/admin (test password `test-pass-123`).
It uses a fake in-memory store, so nothing is uploaded anywhere. The `test/` folder is not deployed.

## Rebuilding the upload library
`admin/blob-client.js` is `@vercel/blob/client` bundled for the browser. After upgrading `@vercel/blob`, run `npm run build:admin`.
