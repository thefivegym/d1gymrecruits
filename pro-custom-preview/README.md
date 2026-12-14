# Custom (unranked) gymnast cards + MYSTORY100 + stickers: PUBLIC TEST PREVIEW

/pro-custom-preview/ (noindex). A copy of the Pro Story Studio from the custom-card build, pointed at a SEPARATE test API
(https://d1gr-pro-api-preview.thefivegym.workers.dev, its own empty D1 database, test mode, Stripe not connected).
The live /pro/ page, the live d1gr-pro-api Worker and its database are not touched.

Differences from the eventual live version (all marked PREVIEW ONLY in pro.js / index.html):
- API base points at the test Worker; sign-in shows the 6-digit code on screen instead of emailing it.
- Checkout is off (message explains); use the codes MYSTORY100 / FIRST100 to try PRO.
- TEST PREVIEW banner, noindex, and a "Reset test account" button.
- Photo + Score uses the newest score-card design from /pro-score-preview/ (score over photo, font + opacity, tighter name-to-score gap, bigger meet/date text; origin 9170879).
