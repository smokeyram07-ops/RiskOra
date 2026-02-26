# 🚀 ForexTracker — Deploy in 3 Steps

## What's inside this folder

```
forextracker/
  index.html          ← App entry point
  package.json        ← Dependencies list
  vite.config.js      ← Build config
  src/
    App.jsx           ← Your full app (all code is here)
    main.jsx          ← Connects app to browser
    index.css         ← Base reset styles
```

---

## ✅ Step 1 — Install Node.js (one time only)

Download and install from: **https://nodejs.org** (pick the "LTS" version)

After installing, open **Terminal** (Mac) or **Command Prompt** (Windows) and check it works:

```
node --version
```

You should see something like `v20.11.0` — any number is fine.

---

## ✅ Step 2 — Run Locally

Open Terminal inside the `forextracker` folder, then run:

```
npm install
npm run dev
```

Open your browser and go to: **http://localhost:5173**

Your app is running! 🎉

---

## ✅ Step 3 — Deploy to Internet (Free)

### Option A — Netlify (Easiest, drag & drop)

1. Run this command to build the app:
```
npm run build
```

2. Go to **https://netlify.com** → Sign up free
3. Drag and drop the **`dist`** folder onto the Netlify page
4. Done! You get a live URL instantly 🎉

---

### Option B — Vercel (Auto-deploy from GitHub)

1. Install Git: **https://git-scm.com**
2. Create account on **https://github.com** and **https://vercel.com**
3. Run these commands inside the `forextracker` folder:

```
git init
git add .
git commit -m "first upload"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/forextracker.git
git push -u origin main
```

4. Go to **https://vercel.com** → New Project → Import from GitHub
5. Click **Deploy** → Get your live URL!

> Every time you change code, just run `git add . && git commit -m "update" && git push`
> Vercel auto-updates your site in 30 seconds.

---

## 🆘 Help

| Problem | Fix |
|--------|-----|
| `npm: command not found` | Re-install Node.js and restart terminal |
| Port 5173 not opening | Try http://localhost:3000 instead |
| White screen after deploy | Check browser console for errors (F12) |
