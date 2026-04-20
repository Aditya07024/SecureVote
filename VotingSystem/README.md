# VotingSystem

Redesigned election workflow with three roles:

- Election Commission: one env-defined login, no registration
- Political Party: full party dossier registration, then election-wise candidate/propaganda submission
- Voter: Aadhaar-based constituency mapping, env-backed OTP, biometric registration, constituency ballot

## Setup
1. `cd server && npm install`
2. `cd ../client && npm install`
3. Configure `server/.env`
4. Start the server once so schema bootstrap runs automatically
5. Optional demo data: `cd server && node seed.js`
6. Run server: `cd server && npm run dev`
7. Run client: `cd client && npm run dev`

## Important env values
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `MOCK_AADHAAR=true`
- `MOCK_OTP=123456`
- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_REFRESH_SECRET`
- `AES_ENCRYPTION_KEY`

## Demo logins after seeding
- Election Commission: uses `ADMIN_EMAIL` and `ADMIN_PASSWORD`
- Party: `party@civicchain.in / Party@1234`
- Voter: `voter@civicchain.in / Voter@1234`

## Main flows
- Landing page shows published election results
- `/register` creates a voter with constituency + biometrics
- `/party-register` creates a political party account and dossier
- `/login` serves voter, party, and commission login
- Commission dashboard schedules elections, invites parties, reviews submissions, and publishes results
- Voter dashboard lists only elections for the voter constituency
- Voting booth accepts fingerprint + face photo before vote submission
