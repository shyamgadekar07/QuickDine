# QuickDine 2.1 • Windows quick start

QuickDine lets diners find restaurants and reserve seats. Owners manage a venue and its guests. Admins review listings. Use sample details only in local demo mode.

## Pehli baar kaise chalayein

1. ZIP ko right-click karke **Extract All** karo. Short path jaise D:\QuickDine use karo. ZIP ke andar se BAT run mat karo.
2. PowerShell mein `node -v` check karo. Node.js 22.20 or newer recommended. This build was tested with Node 24.24 on Linux.
3. QuickDine folder mein **START.bat** double-click karo. Terminal open rakho. First start par six sample restaurants aur demo accounts create honge.
4. Chrome mein http://127.0.0.1:5000 open karo. Server aur UI same address par hain. Internet, npm install, Atlas aur Cloudinary local demo ke liye required nahi hain.
5. Stop karne ke liye terminal mein Ctrl+C dabao. Restart ke baad dobara sign in karo. Data server/data/quickdine.json mein save hota hai. Uploaded photos server/data/images mein rehte hain.

Alternative from the extracted folder containing START.bat, in PowerShell or Command Prompt

    npm start

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Diner | user@example.com | QuickDine!26 |
| Owner of L'Essence | owner@example.com | QuickDine!26 |
| Admin | admin@example.com | QuickDine!26 |

The other five sample owners use chef1@example.com through chef5@example.com with the same demo password. Demo accounts are public. Keep the server on loopback. Do not use personal information. Sign out between roles, or use separate browser profiles.

## Five-minute demo and manual browser checklist

- Sign in as diner. Search French, save L'Essence using the heart, open Saved and select the restaurant. Saved items stay in that browser per account. Guest saves are separate.
- Choose tomorrow, two guests and 18:00. Seat count starts at 20 in a fresh demo. Enter an occasion and confirm. Copy the QD reference. My bookings should show the same reference. Reopen the date to see 18 seats left.
- Sign in as owner. Check the booking and special request in Owner studio. Owners may cancel future bookings or mark past ones completed. Sign back in as diner and cancel an upcoming booking. Confirm 20 seats are available again.
- Use Create an account and select Restaurant owner. Submit a new profile with available times such as 18:00,19:30 and an optional PNG or JPEG. Check pending status. Sign in as admin, inspect details and approve. Search for the venue as a diner. Try rejection, editing and resubmission too.
- Repeat on a narrow viewport around 390 px and a desktop viewport around 1280 px. Check navigation, input fields, image sizing, disabled slots and cancellation confirmation.

All dates and times use India Standard Time, including the original fictional New York listings. Price symbols indicate a tier. No money changes hands.

## Troubleshooting

- If node is missing, install Node.js and reopen the terminal.
- If port 5000 is busy, run `$env:PORT="5050"` in PowerShell, then `npm start`. Open http://127.0.0.1:5050.
- If modules are missing, first extract the entire archive again. To restore dependencies online, run `npm ci --prefix client` and `npm ci --prefix server` from the root, then `npm run build`.
- After editing client/src/App.tsx or server/models, run `npm run build` in the root and restart. CSS changes go directly in client/public/style.css. Refresh the browser.
- For an isolated automated check run `npm test`. Tests create temporary sample data and remove that test folder afterwards. The actual database stays untouched.

## Optional MongoDB setup

1. Stop the demo. In server copy .env.example to .env. Supply your own MONGODB_URI with an explicit database name and a private JSON_SECRET. Generate the secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Keep it private. Set CLOUDINARY_URL only if you want Cloudinary image uploads.
2. Run npm start and open /api/health. Confirm mode is mongo. No sample users or automatic migration in this mode. If MongoDB fails to connect, startup stops. Keep a backup before using existing collections.
3. For a new database, register a diner with your own email. In your MongoDB management console, change only that account's role to admin in users. Sign out and back in. Register a separate owner, submit a venue and approve it. Previous sample datasets may have several restaurants assigned to one owner. Assign a distinct owner per listing before using the owner screen.
4. Remove MONGODB_URI from your local configuration to return to demo mode. No database reset is needed. Never commit .env or data. If credentials from the original upload were real, rotate them before reuse.

Read QuickDine_Report.md for the audit, DEMO.md for the walkthrough, DEPLOY.md for hosting and INTERVIEW.md for interview practice.

## New in 2.1

Sign in again after upgrading. Authentication now uses tab session storage. Saved places remain in browser local storage. To move an upcoming booking at an approved venue, open My bookings → Reschedule. Select a new time or party size, then Save changes. The booking reference stays the same.

For an optional browser run, install Python and run these commands from the project root. This uses temporary demo data and requires a Chromium download on first setup.

    python -m pip install playwright
    python -m playwright install chromium
    python browser-test.py

Set CHROMIUM_PATH only to use a compatible existing Chromium executable. The packaged build and npm test do not require Python.
