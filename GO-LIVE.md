# Put EzyDhandha online

Do the steps in this order. Keys go only into `backend/.env.live` and Vercel. Never put them in a chat, an email or GitHub.

## 1. Brevo

1. Open an account at brevo.com.
2. Under Senders, Domains & Dedicated IPs, add the address your emails come from and verify it. Best is an address on your own domain, with the DNS records Brevo shows. Emails from an unauthenticated address, such as a Gmail address, often land in spam or are blocked.
3. Under SMTP & API, open the SMTP tab. You need the login shown there and an SMTP key. An API key does not work.
4. Under Security, Authorized IPs, turn off blocking for SMTP keys. Supabase sends from addresses that change, so with blocking on, Brevo refuses every email with "Unauthorized IP address".

## 2. Supabase

1. Sign in at supabase.com with the account that owns the project, and make a token under Account, Access Tokens.
2. Open `backend/.env.live` and fill in the token, the Brevo login, the SMTP key and the sender address. If the file is missing, copy `backend/live-settings.example` to that name.
3. In `backend`, run these one after another:
   - `npm run live -- check` shows what is in the online database. It changes nothing.
   - `npm run live -- setup` adds the tables, the rules, the Brevo email and the sign-in settings. It stops without a change if the database holds something else.
   - `npm run live -- admin` opens the super admin account. It sends no email and sets no password.

The online database starts with no people, orders or agents. The sample data stays on your computer. Never run `npm run team-logins`, `npm run demo` or `supabase/seed.sql` against the live project.

## 3. Vercel

1. Before the code is merged, make a **second** project from the same GitHub repository and name it `ezydhandha-app`. This reserves the address. The first deployment does not matter yet.
2. Check that it really got the address `ezydhandha-app.vercel.app`. If not, change the address in `vercel.json`, in both places, **before** merging. Otherwise sign-ins would go to an address that is not yours.
3. Under Domains, add the admin, owner and dev addresses from `backend/.env.live`.
4. Under Environment Variables, choose Production and paste the whole of `backend/.env.vercel`. The setup step made that file.
5. Under Settings, set Root Directory to `frontend/dashboards` and Framework Preset to Next.js.
6. Merge the code. Vercel then deploys the dashboards and the website.

If you change an address later, change it in `backend/.env.live`, run `npm run live -- setup` again, and update the values in Vercel.

## 4. First sign-in

Each team has its own login page. It opens only on that team's address.

| Who | Login page |
| --- | --- |
| Super admin | https://ezydhandha-owner.vercel.app/super-admin-login |
| Admin | https://ezydhandha-admin.vercel.app/admin-login |
| Core developer | https://ezydhandha-dev.vercel.app/developer-login |

1. Open the super admin login page, choose "Forgot your password?" and enter the super admin's email.
2. Open the link in the email, choose a password, and scan the phone code with an authenticator app.
3. Under Team, add the admins and core developers.

## 5. Check before you tell anyone

- Open an agent buyer account with a real email address. The email arrives from your sender address, and the account opens only after its link.
- Send an order, and see it on the admin dashboard.
- Payments stay off until you add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` in Vercel. The webhook address is `/api/razorpay` on the website's address.
