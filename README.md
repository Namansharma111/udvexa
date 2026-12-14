# Udvexa

Website, admin dashboard and REST API for Udvexa. Built with MongoDB, Express, React, Node and TypeScript.

## Start it on your computer

You need [Node.js](https://nodejs.org) 20 or newer. Nothing else has to be installed.

```powershell
npm install
npm run dev
```

| What | Address |
| --- | --- |
| Website | http://localhost:5173 |
| Admin dashboard | http://localhost:5173/admin |
| API documentation | http://localhost:5000/api/docs |

The first start creates `.env`, downloads MongoDB (about 740 MB, once) and fills the database with starting content.
**Your admin email and password are in `.env`**, under `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Change the password from *My account* after logging in.

If MongoDB will not start on Windows, install Microsoft's [Visual C++ runtime](https://aka.ms/vs/17/release/vc_redist.x64.exe), or put a MongoDB Atlas address in `MONGODB_URI` and run `npm run dev:app`.

## Folders

```
apps/web         React website and admin dashboard
apps/api         Express API. Knows nothing about React.
packages/shared  Validation rules and types used by the website, the API and, later, the mobile app
docs             API documentation
```

Inside `apps/api/src`: `config`, `middleware`, `services` (email, images), `utils`, `routes`, `seed`, and one folder per feature in `modules`.
Inside `apps/web/src`: `api` (the one network client), `services`, `hooks`, `context`, `components`, `layouts`, `pages`, `admin`, `seo`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Database, API and website together |
| `npm test` | API tests. The database must be running. |
| `npm run typecheck` | Check types everywhere |
| `npm run build` | Production build. Keep the API running so course and article pages reach the sitemap. |
| `npm run seed` | Fill any empty collections. Never overwrites your edits. |

## Before launch

1. **Content.** In the admin dashboard, replace the demo testimonials and results, add faculty, and set your phone and WhatsApp number under *Website content*. Check every course's duration and learning modes: they are sensible starting values, not confirmed facts.
2. **Legal pages.** The privacy policy and terms are drafts. Have them reviewed.
3. **Database.** Create a MongoDB Atlas cluster and set `MONGODB_URI`.
4. **Images.** Add Cloudinary keys.
5. **Email.** Add SMTP details. Until then, password-reset and enquiry emails are only printed in the API console.

## Putting it online

**API** (Render, Railway or any Node host): build with `npm install && npm run build -w @udvexa/api`, start with `npm run start:api`. Set everything in `.env.example` except `API_PORT`, with `NODE_ENV=production`, `TRUST_PROXY=1`, `WEB_URL=https://www.udvexa.com` and `WEB_ORIGINS=https://www.udvexa.com`. Run `npm run start:seed -w @udvexa/api` once.

**Website** (Vercel, Netlify or any static host): set `VITE_API_URL=https://api.udvexa.com/api/v1`, build with `npm run build -w @udvexa/web`, publish `apps/web/dist`. Rebuild after adding courses or articles to refresh the sitemap.

Host the API on `api.udvexa.com`, and redirect `udvexa.in` to `udvexa.com`. The login cookie is only shared within one domain, so logging in from `.in` would not work.

## Adding the mobile app

Create `apps/mobile` with React Native and import `@udvexa/shared` for the same types and validation. Send `X-Client: mobile` with auth requests to receive the refresh token in the response, and store it in secure device storage. See [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

New features (tests, payments, live classes) each become a folder in `apps/api/src/modules`, mounted in `routes/v1.ts`.

## Replacing photos, logo and demo content

- **Course cards and brochures**: in Admin, open Courses and edit a course. The "Course card" group holds the target year, badge, dates, timings and the brochure PDF (stored in MongoDB, up to 10 MB). Untick the demo boxes once the real fees and dates are in.
- **Goal cards**: photos are under `goals` in `apps/web/src/config/images.ts`; colours and wording are in `apps/web/src/config/goals.ts`.
- **Enrol Now requests** appear in Admin, Enquiries, with the type Enrolment. No payment is taken.

- **Photos:** every dummy photo is listed in `apps/web/src/config/images.ts`. Put your own in `apps/web/public/images` and change the matching line. A photo added to a course, category or teacher in the admin dashboard takes priority. The dummy photos load from Unsplash, so they need an internet connection.
- **Logo:** the files are in `apps/web/public/brand` (full, with tagline, white, and icon only).
- **Course fees, syllabus, batches and timings:** Admin > Courses > edit a course. Untick "Mark fee as demo" and "Mark timings as demo" once the details are real.
- **Teachers:** Admin > Faculty profiles. Edit the demo profiles, add a photo, and untick "Mark as demo content".
