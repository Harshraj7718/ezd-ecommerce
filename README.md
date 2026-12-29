# EzyDhandha

| Folder | What it holds |
| --- | --- |
| `frontend/website` | The public website. This is the only part that is live. |
| `frontend/dashboards` | Sign-in, the client and builder account pages, and the three team dashboards (Next.js). |
| `backend` | Database, access rules, sign-in settings, emails and their tests (Supabase). |

To put it online, follow [GO-LIVE.md](GO-LIVE.md).

## Run it on your computer

Docker Desktop must be open. The first time, run `npm install` in `backend` and in `frontend/dashboards`, copy `frontend/dashboards/.env.example` to `.env.local`, and paste in the publishable key that `npx supabase status` shows in `backend`.

1. In `backend`: `npm start`
2. In `frontend/dashboards`: `npm run dev`
3. In this folder: `node .claude/serve.js`

| Address | What opens |
| --- | --- |
| http://localhost:4173 | Website. Clients and builders sign in here, and their account pages are part of the shop. |
| http://admin.localhost:3000/admin-login | Admin |
| http://owner.localhost:3000/super-admin-login | Super admin |
| http://dev.localhost:3000/developer-login | Core developer |
| http://localhost:54324 | Test mailbox. Every email lands here, none is really sent. |

**First super admin:** open an account on the website, then run `npm run first-admin -- your@email.com` in `backend`. They add admins and core developers under Team with an email address and a password. An invite link still works for another super admin, an agent seller, or someone who already has an account.

**Team logins on your computer:** `npm run team-logins` in `backend` makes one login each for Admin, Super admin and Core developer and saves them in `backend/local-logins.txt`. Git ignores that file. These three skip the email code; every other team account needs it. Never run this against the live project.

**First admin:** sign in as super admin, invite a second email address as Admin, and open the link in a private window. The admin needs an authenticator app on their phone. A super admin cannot open the admin dashboard, because nobody should approve their own work.

**Finished work:** a core developer sends a ticket with a screenshot, or asks that a live project counts as done. An admin or super admin approves it or sends it back under Approvals.

**Groups:** under Developers, an admin or super admin puts core developers in a group and gives it a project.

**Our own agents:** an admin adds them under Shop. They show under All bots on the website and in the account of an agent buyer. The ready-made bots with a demo still come from `frontend/website/assets/js/data.js`.

**Super admin numbers:** the Overview shows website visits, agents being built and delivered, quotes not accepted, why buyers said no, refund causes, admins and core developers. A visit is one browser on one day, sent by the website to `/api/visit`. It needs `REPORT_KEY`, and only totals are kept.

**Company card:** every account has one on its overview and profile page: name, designation, email, company ID and the day the account was opened. The ID (for example `EZY-KABIR-01`) is made when the person first opens their account and never changes. A core developer gets it once the profile is complete. "Change picture" offers 12 drawn faces.

**Colours:** the team dashboards open in light, the shop and account pages in dark. The sun or moon button changes it.

**Strikes:** under Team, a super admin sends a warning to an admin or a core developer, or takes it back. Only that person and the super admins see it.

**First core developer:** a super admin invites them under Team. A core developer sees projects, tickets, the team and the chat, and never clients, orders or money. They complete their profile first (email, country, bank account) and then get a company ID such as EZY-IMRAN-01.

**Error reports:** the dashboards record their own errors for the core developer. This needs the same key in two places. On your computer both are set already: `REPORT_KEY` in `frontend/dashboards/.env.local` (copy it from `.env.example` if it is missing) and `backend/supabase/seed.sql`. On the live site, make a long random key, save it as `REPORT_KEY` in Vercel, and run `select private.set_report_key('the key');` in the database. Errors show under Projects, inside "EzyDhandha website and dashboards". Make a ticket from one; closing that ticket marks the error as fixed.

**Second super admin:** invite one as soon as you can, under Team. If you lose your phone, only another super admin can reset your sign-in code.

**Sample orders:** `npm run demo -- your@email.com` in `backend` fills an account that has no orders yet with made-up ones.

**First builder:** choose Builder when you open an account and send the application. A client account only buys and a builder account only sells. An admin approves it under Builders, then checks each agent before it goes on sale. An admin prepares payouts and a super admin approves them.

**Contact details:** a super admin sets the public email, phone and address under Settings. They show on the Contact page and in Help. The terms and the policy are in `frontend/dashboards/app/company`; have a lawyer read them before going online.

**Builders in other countries:** the list of countries and their identity papers is in `frontend/dashboards/lib/identity.ts`. India needs a PAN card and an IFSC code, every other country another paper and a SWIFT code. Prices and payouts are in rupees only.

**Online payment:** open a Razorpay account, switch it to Test mode, make test keys, and put them in `frontend/dashboards/.env.local` as `RAZORPAY_KEY_ID` (starts with `rzp_test_`) and `RAZORPAY_KEY_SECRET`. Restart the dashboards. Only test keys work on your computer, and only live keys work on the live site. On the live site also add `RAZORPAY_WEBHOOK_SECRET` and the webhook `payment_link.paid` for `/api/razorpay`, make a long random `PAY_KEY`, and run `select private.set_pay_key('the key');` in the database. Refunds are sent by hand in Razorpay, then marked in the admin dashboard.

**Names:** the pages say agent buyer and agent seller. In the code and the database they are still `client` and `builder`.

**Email check:** on your computer a new account opens at once, without a link in an email. On the live Supabase project, "Confirm email" must be on.

## Tests

Run `npm test` in `backend`, then in `frontend/dashboards` (with steps 1 and 2 running, after `npm run build`). They fill the local database with test people. `npm run reset` in `backend` empties it, including your own local account.
