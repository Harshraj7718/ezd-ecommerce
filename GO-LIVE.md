# Put EzyDhandha online

Do the steps in this order. Keys go only into `backend/.env.live` and Vercel. Never put them in a chat, an email or GitHub.

## 1. Brevo

1. Open an account at brevo.com.
2. Under Senders, Domains & Dedicated IPs, add the address your emails come from and verify it. Best is an address on your own domain, with the DNS records Brevo shows. Emails from an unauthenticated address, such as a Gmail address, often land in spam or are blocked.
3. Under SMTP & API, open the SMTP tab. You need the login shown there and an SMTP key. An API key does not work.
4. Under Security, Authorized IPs, turn off blocking for SMTP keys. Supabase sends from addresses that change, so with blocking on, Brevo refuses every email with "Unauthorized IP address".

Brevo must also activate SMTP sending. Until then it refuses every email with "Your SMTP account is not yet activated", and only Brevo can change that.

### Or send through a Hostinger mailbox

1. In Hostinger, under Emails, make the mailbox your emails come from, such as `no-reply@ezydhandha.com`. The domain needs Hostinger's email records.
2. In `backend/.env.live`, set `MAIL_SERVICE=hostinger`, the mailbox as `SENDER_EMAIL` and its password as `HOSTINGER_PASSWORD`.
3. In `backend`, run `npm run live -- mail`. It tests the password, then changes only the email settings. It sends no email.

A mailbox has a daily sending limit. To go back to Brevo, set `MAIL_SERVICE=brevo` and run the same command.

## 2. Supabase

1. Sign in at supabase.com with the account that owns the project, and make a token under Account, Access Tokens.
2. Open `backend/.env.live` and fill in the token, the Brevo login, the SMTP key and the sender address. If the file is missing, copy `backend/live-settings.example` to that name.
3. In `backend`, run these one after another:
   - `npm run live -- check` shows what is in the online database. It changes nothing.
   - `npm run live -- setup` adds the tables, the rules, the email service and the sign-in settings. It stops without a change if the database holds something else.
   - `npm run live -- admin` opens the super admin account. It sends no email and sets no password.

The online database starts with no people, orders or agents. The sample data stays on your computer. Never run `npm run team-logins`, `npm run demo` or `supabase/seed.sql` against the live project.

## 3. Vercel

One project publishes everything: the shop, the accounts and the team dashboards. The live build copies the shop into the dashboards app (`frontend/dashboards/build-live.mjs`).

1. In the project, under Settings, Environment Variables, choose Production and paste the whole of `backend/.env.vercel`. The setup step made that file.
2. Under Settings, Build and Deployment, set Root Directory to `frontend/dashboards`, and keep "Include files outside the root directory" on. The build needs the shop's folder. `frontend/dashboards/vercel.json` sets the framework and the build command.
3. Under Settings, Domains, add `owner.ezydhandha.com`, `admin.ezydhandha.com` and `dev.ezydhandha.com`. Vercel shows a CNAME record for each. Add those where the domain is managed.
4. Merge the code. Vercel then publishes the new version.

If you change an address later, change it in `backend/.env.live`, run `npm run live -- setup` again, and update the values in Vercel.

## 4. First sign-in

Each team has its own login page. It opens only on that team's address.

| Who | Login page |
| --- | --- |
| Super admin | https://owner.ezydhandha.com/super-admin-login |
| Admin | https://admin.ezydhandha.com/admin-login |
| Core developer | https://dev.ezydhandha.com/developer-login |

Every team sign-in takes the password and then a code sent by email. So emails must work first (part 1). Without them, no team member can get in.

1. Open the super admin login page, choose "Forgot your password?" and enter the super admin's email.
   `npm run live -- link` in `backend` shows the same one-time link in your terminal instead. Do not share it.
2. Open the link and choose a password. Then sign in with it, press "Email me a code" and type the code from the email.
3. Under Team, add the admins and core developers.

## 5. Check before you tell anyone

- Open an agent buyer account with a real email address. The email arrives from your sender address, and the account opens only after its link.
- Send an order, and see it on the admin dashboard.
- Payments stay off until you add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` in Vercel. The webhook address is `/api/razorpay` on the website's address.
