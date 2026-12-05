# Latchwell

Latchwell is a home automation multi-agent coordinator. A household defines rooms, devices, and scenes. Running a scene queues a `SCENE_RUN` job. The worker checks house rules in code, then either writes device target states into SQLite or blocks the whole scene and records why.

There is no hardware and no network call to a device. No paid API is used.

The seeded away scene, Leave for the train, tries to unlock the front door. `STAY_HOME_LOCK` is active, so that run is blocked. Lights for sleep locks the door and completes.

Website: https://imrandev.bd

## Features

- **Four device kinds.** Lights store on and brightness. Locks store locked. Thermostats store mode and setpointC. Plugs store on. State is JSON in SQLite.
- **Scenes.** A scene has a mode: home, away, or sleep. Each step points at one device and a target JSON document.
- **STAY_HOME_LOCK.** When the rule is active, an away scene that sets any lock to unlocked is blocked. Home and sleep modes are not covered by this rule. An away scene that keeps the lock engaged can still complete.
- **COMFORT_BAND.** Thermostat targets must be numbers from 16 through 26 degrees Celsius. A setpoint outside that band blocks the scene.
- **coordinatorEnabled.** The settings flag. When it is false, the worker writes targets and skips both checks. The note says the flag was off.
- **SCENE_RUN jobs.** Queue from the household desk or the admin jobs page. npm run jobs and the admin button drain pending rows.
- **Permissions in the database.** Roles and permissions are rows. Staff receive admin.access and the household permissions. They do not receive roles.manage or users.delete.
- **Audit and CSV.** Mutations land in the audit log. Scene runs export as CSV with formula characters neutralized.

## Windows install

Requirements: Node.js 20 or newer, npm, and a terminal in this folder.

```powershell
cd C:\Users\USER\Documents\future950\apps\home-automation-agent
copy .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Open http://localhost:3000.

If `.env` is already present, skip the copy. `DATABASE_URL` points at `prisma/dev.db`.

## Environment

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | SQLite file, `file:./dev.db` (resolved under `prisma/`) |
| `AUTH_SECRET` | HMAC secret for the httpOnly session JWT. Use at least 32 characters. |
| `NEXT_PUBLIC_APP_URL` | Public origin used by metadata, sitemap, and robots. |

## Migrate, seed, develop, produce

```powershell
npx prisma db push
npm run db:seed
npm run dev
npm run build
npm start
npm run jobs
npm run check-rules
```

`npm run jobs` processes pending `SCENE_RUN` jobs and exits. Admin → Jobs has the same button. Do not leave `npm run dev` running when you are finished.

`npm run check-rules` runs the coordinator cases without the database: away unlock blocked, sleep completed, comfort band, and the feature flag.

## Evaluation logins

| Role | Email | Password |
| --- | --- | --- |
| ADMIN | admin@homeauto.test | Admin12345! |
| STAFF | staff@homeauto.test | Staff12345! |
| USER | user@homeauto.test | User12345! |

Change these before any shared deployment. Staff can run the admin desk, content, jobs, and the run CSV. Staff cannot edit roles or delete users. The server checks the role name for those two actions, and the STAFF role is not granted `roles.manage` or `users.delete`.

## Coordinator

Implemented in `src/lib/coordinator.ts`:

- `STAY_HOME_LOCK` — an away scene that sets any lock target to `locked: false` is blocked. Other targets in that scene are not written. Home and sleep modes are outside this rule. An away scene that keeps locks engaged can complete.
- `COMFORT_BAND` — a thermostat target whose `setpointC` is not a number from 16 through 26 blocks the scene.
- Active rule codes with no function are named in the note and do not block. Seeded `GUEST_UNLOCK` is inactive and has no check.
- `coordinatorEnabled=false` in Admin → Settings writes targets and skips both checks. The note says the flag was off.

## Structure

```
prisma/schema.prisma       models and SQLite
prisma/seed.ts             Maple Court, blocked away run, completed sleep run
scripts/process-jobs.ts    worker entry for npm run jobs
scripts/check-rules.ts     coordinator assertions
src/middleware.ts          httpOnly cookie gate
src/lib/coordinator.ts     conflict rules
src/lib/jobs.ts            SCENE_RUN queue
src/app                    public site, household desk, admin
```

## Routes

Public: `/`, `/about`, `/features`, `/pricing`, `/blog`, `/blog/[slug]`, `/contact`, `/login`, `/register`, `/privacy`, `/terms`, `/forbidden`, `/server-error`.

Household desk: `/dashboard`, `/rooms`, `/rooms/[id]`, `/devices`, `/devices/[id]`, `/scenes`, `/scenes/[id]`, `/runs`, `/rules`, `/notifications`, `/profile`, `/settings`.

Admin: `/admin`, `/admin/homes`, `/admin/rooms`, `/admin/devices`, `/admin/scenes`, `/admin/scenes/[id]`, `/admin/rules`, `/admin/runs`, `/admin/jobs`, `/admin/users`, `/admin/roles`, `/admin/permissions`, `/admin/notifications`, `/admin/audit`, `/admin/settings`, `/admin/blog`, `/admin/contacts`, `/admin/testimonials`, `/admin/pricing`, `/admin/media`.

CSV: `/admin/runs/export`, `/admin/devices/export`.

Failed renders use `src/app/error.tsx` and the page `/server-error`. There is no `/500` route.

## Limits

Device state is JSON text in SQLite, not a live device. Role changes apply to server actions immediately. The middleware cookie still carries the previous role until the next sign-in. Plan prices describe the product. This desk does not charge a card. Deleting a scene removes its run rows; the audit log keeps the earlier note.

## License

MIT. See `LICENSE`.

## Contact

Imran Ahmed
Email: me@imrandev.bd
GitHub: https://github.com/imranbru99
