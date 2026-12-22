# QuickDine 2.1 | Upgrade and verification report

21 December 2026 · Based on the uploaded QuickDine 2.0 archive

**Result** — The offline project built successfully and passed local API, rendering and Chromium checks. A single-instance deployment configuration is included. No live deployment or production database access took place.

## What the project actually runs

React 19 and TypeScript render a hash-routed single page. A custom build script bundles production React modules. Express serves the page and API from the same origin. TypeScript Mongoose models validate records for either a local JSON file or MongoDB. The sample catalogue has six venues. Cloudinary is optional in MongoDB mode.

## Findings and changes

| Finding in the supplied version | Change in this release |
| --- | --- |
| Changing a reservation required cancelling first | PUT /api/bookings/:id/reschedule checks diner ownership, future status, venue approval, duplicates and capacity before replacing the booking. It excludes the current booking from seat usage and retains the reference. |
| Seat counts could stay stale after a conflict | Refresh control, loading and no-fit feedback, automatic availability refresh on failed submission and checks before confirmation |
| Availability repeatedly scanned every confirmed reservation at a venue for each time | Filter to the requested date, aggregate by slot in one pass and add MongoDB indexes for venue availability and diner history. No load benchmark was run. |
| The featured sort did not reorder cards and new listings could rank as five-star venues | Prioritize featured or exclusive venues, sort reviewed venues above unrated ones and add high-to-low price sorting |
| A venue named Featured could conflict with the collection route | Reserve that slug on submission. Rename any existing conflicting slug in a backed-up database before deployment. |
| Long-lived browser storage kept the bearer token across sessions | Move authentication to session storage, clear the old local token and keep saved venues separate. Sign in again after upgrading. |
| Missing deployment variables could start a seeded demo | Require MongoDB in production, retain loopback-only demo access and provide a non-root Docker runtime |
| Account and upload requests lacked throttling | Per-address, in-memory fixed windows of 20 auth submissions and 30 owner profile requests per minute, plus multipart limits, stricter email and password checks, bearer scheme checks and browser security headers |
| Reviewing lists required scrolling | Search bookings by reference, name or date. Filter admin approval requests to pending listings. Admin reservation search covers only the latest ten. |
| Sign-in errors and unavailable venues could be hard to recover from | Native modal dialog, inline account errors, keyboard focus styles, unavailable venue message, dashboard retry and mobile layout changes |

## Verification record

| Check | Observed result |
| --- | --- |
| Original build and baseline | Passed 32 counted API requests and five simulated DOM screens |
| Updated npm run build | Passed client type check, production bundling and server model compilation on Linux, Node 24.24.0 |
| Updated npm test | Passed 48 counted HTTP checks, static asset and header assertions, a concurrent last-seat race with one success and one conflict, and restart persistence |
| Reschedule coverage | Rejected another diner, an owner, invalid date, over-capacity and cancelled reservations. Failed changes preserved seats. A valid move released the original slot and retained the reference. Resizing in the same slot reached full capacity. |
| Simulated DOM | Home, venue detail and all three dashboards rendered |
| Chromium via Playwright | Passed at 1280 × 850 and 390 × 850. Checked search, saved venues, booking, rescheduling, owner and admin visibility, pending filter, cancellation and page width at selected steps. |
| Deployment checks | Production startup refused a missing MongoDB URI. npm ci dry runs resolved both lockfiles offline. Docker image build and fresh online dependency installation remain unverified. |

See TEST-RESULTS.txt for the request log. The browser suite runs separately with python browser-test.py. The sample records used for testing are excluded from the release.

## Remaining limits and priorities

1. **Before public use** — Run staging checks with MongoDB, Cloudinary, HTTPS and backup restoration. Test actual photo uploads. File checks currently inspect size and leading bytes only. Add image decoding, re-encoding and orphan cleanup. Run a current dependency advisory scan. No live registry audit was completed.
2. **Before scaling** — Keep one application process. The in-memory write queue and request limits are per process. Use database-level atomic seat allocation and shared rate limits before adding replicas. Large admin queries still read entire collections. Add pagination and server-side aggregation.
3. **Accounts** — Tokens remain readable by JavaScript and valid until expiry even after browser sign-out. Add server-side revocation, email verification, account recovery and stronger administrator authentication. Registration does not prove restaurant ownership.
4. **Product** — Times use IST even for fictional overseas addresses. Availability counts seats per slot without seating duration or table combinations. Ratings are catalogue values. Saved venues are browser-local. Payments, reminders, waitlists and verified reviews remain future features.
5. **Coverage** — Windows START.bat, physical phones, assistive technologies, external services and a real hosting environment were not exercised. The browser run checked selected flows and widths, not every layout or browser. No real customer records were used.
