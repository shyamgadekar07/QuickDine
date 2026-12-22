# QuickDine | Five-minute presentation

Start with START.bat on Windows or npm start from the project root. Visit http://127.0.0.1:5000. Use fictional details. All three demo accounts use QuickDine!26. Sign out between roles.

## 1 · Explain the problem

“Customers want to know if a table is available before visiting a restaurant. QuickDine shows how many seats are left at each time. Restaurant owners manage reservations and admins check listings before customers can book.”

## 2 · Diner | user@example.com

1. Click Sign in and enter the diner details. Search for French. Save L'Essence with the heart, open Saved and click its card.
2. Keep tomorrow and two guests. In a fresh demo the 18:00 button shows 20 seats. Select it, add Birthday and Window seat, then confirm. Read the QD reference aloud.
3. Open My bookings. Enter part of the reference in the search field. Choose Reschedule, set Party size to 3, select 19:00 and Save changes.
4. Show the same reference and new time. Open Book again for the same date. Expect 20 seats at 18:00 and 17 at 19:00 on a fresh demo. Do not submit a second booking.

“The server checks availability again when I save. If the new slot is full, the original reservation stays in place.”

## 3 · Owner | owner@example.com

Open Owner studio. Search for the reference under Guest reservations. Point out the party size, time, occasion and request. A future booking can be cancelled. Once the booking time passes, the owner can mark it completed. Leave this reservation active for the final step.

## 4 · Approval | new owner and admin@example.com

1. Sign out. Select Sign in → Create an account. Use a fresh fictional email, an eight-character or longer password and Restaurant owner.
2. Enter a unique name such as Baramati Garden 01, chef Asha, cuisine Maharashtrian, address 12 Garden Road, city Baramati, 24 seats and a short description. Keep the default slots. Submit for approval. Point out the pending badge.
3. Sign out and sign in as admin. Select Pending only. Inspect View details, then Approve. Open Explore and search Baramati. The new venue should appear.

## 5 · Close the loop

Return to the diner account. Open My bookings → Cancel and confirm. Show the cancelled badge and the released seats using Book again.

“React and TypeScript handle the screens. Express validates permissions and booking rules. Today I used the local JSON demo with Mongoose validation. The hosted configuration uses MongoDB. The current queue protects bookings inside one running server process.”

If the demo has prior bookings, compare the before and after counts instead of assuming 20 free seats. All times are IST.
