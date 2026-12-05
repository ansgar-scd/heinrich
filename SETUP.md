# Setup & Automatischer Sync (0 €/Monat)

Diese Anleitung beschreibt die einmalige Einrichtung, damit **Heinrich 80er — Replay ’26** dauerhaft kostenlos auf **Cloudflare Pages** läuft und sich jede Woche vollautomatisch aktualisiert.

---

## 1. Repository auf GitHub hochladen

```bash
git init
git add .
git commit -m "feat: Heinrich 80er — Replay ’26"
git branch -M main
git remote add origin https://github.com/<DEIN-USER>/heinrich-recap.git
git push -u origin main
```

> Hinweis: `.env` ist in `.gitignore` ausgeschlossen und wird niemals mit hochgeladen.

---

## 2. GitHub Secrets eintragen

Öffne in deinem GitHub-Repo **Settings → Secrets and variables → Actions → New repository secret** und lege zwei Secrets an:

| Secret | Woher bekommst du es? |
| --- | --- |
| `APIFY_TOKEN` | [Apify Console](https://console.apify.com/account/integrations) → **Personal API tokens** (Free Tier: $5/Monat gratis). |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) → **Create API key** (`AIza...`, Free Tier für `gemini-2.5-flash-lite`). |

---

## 3. Wöchentlichen Apify-Schedule + Webhook anlegen

Der Apify-Schedule scrapt wöchentlich im **Rolling Window** nur die neuesten **80 Posts** von `@heinrich80er` (< $1/Monat im Free Tier) und triggert per Webhook GitHub `repository_dispatch` (umgeht GitHubs 60-Tage-Inaktivitätssperre).

1. **GitHub Personal Access Token (Fine-grained)** erstellen:
   - GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens**
   - Nur Zugriff auf dieses Repository, Berechtigung: **Contents: Read and write**.
2. **Apify Schedule** erstellen ([Apify Console → Schedules](https://console.apify.com/schedules)):
   - **Actor:** `clockworks/tiktok-data-extractor`
   - **Cron:** `0 4 * * 1` (jeden Montag um 04:00 Uhr), **Timezone:** `Europe/Berlin`, **Exclusive:** aktiviert.
   - **Input JSON:**
     ```json
     {
       "profiles": ["heinrich80er"],
       "resultsPerPage": 80,
       "shouldDownloadVideos": false,
       "shouldDownloadCovers": false
     }
     ```
3. **Apify Webhook** am Schedule hinzufügen:
   - **Event:** `ACTOR.RUN.SUCCEEDED`
   - **Request URL:** `https://api.github.com/repos/<DEIN-USER>/heinrich-recap/dispatches`
   - **Headers:**
     ```json
     {
       "Authorization": "Bearer <DEIN-GITHUB-PAT>",
       "Accept": "application/vnd.github+json"
     }
     ```
   - **Payload Template:**
     ```json
     {
       "event_type": "apify-tiktok-sync",
       "client_payload": {
         "resource": {{resource}}
       }
     }
     ```

**Fail-Safe:** Liefert Apify weniger als 5 Einträge oder schlägt ein Aufruf fehl, bricht `scripts/sync.mjs` ohne Commit ab — die Live-Website bleibt unbeschädigt.

---

## 4. Kostenloses Hosting auf Cloudflare Pages

1. Öffne [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages → Create → Pages → Connect to Git**.
2. Wähle dein GitHub-Repository `heinrich-recap`.
3. Build-Einstellungen:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Klicke **Save and Deploy**. Jeder wöchentliche Sync-Commit löst automatisch einen neuen Produktions-Build aus.

---

## Lokale Entwicklung & Daten-Rebuild

```bash
npm install
npm run data:build   # Lokale JSON-Daten + .webp-Cover neu erzeugen
npm run dev          # Lokaler Dev-Server
npm run build        # Produktions-Build prüfen
```
