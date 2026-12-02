# Walkthrough video outline

The video linked in the README (https://www.youtube.com/watch?v=cLlBRwPkJnk, "Capstone project") was recorded
before incident grouping and verification were built, so it does not show them. Record a short second video, or
re-record, and add its link to the README. Nothing below has been recorded yet.

The seed data already holds an outage incident (three grouped reports), one suggested report and one flagged report, so the coordinator demo needs no extra reports. Use the deployed app after running `npx prisma migrate deploy`, or the local app with `npm run db:seed`. About 8 minutes.

| Time | Show                                   | Say                                                                                                     |
| ---- | -------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 0:00 | Title, repository, README              | The problem, the three objectives, Ndera Sector.                                                        |
| 0:45 | `docs/ARCHITECTURE.md` diagram         | React web, Expo Android, one Express API, PostgreSQL; routes, services, domain; why polling.            |
| 1:30 | Customer report on the web             | Three steps, registered service location, reference number.                                             |
| 2:15 | Guest report on a phone                | No account, "Use my location", written place, photo, SMS link, privacy of the link.                     |
| 3:00 | Second guest report 100 m away         | Two outage reports near each other. Open the coordinator dashboard: "Check grouping" chip.              |
| 3:45 | Report page, Incident panel            | Suggestion is not a merge. Press "Same incident": 2 customers affected, priority rises.                 |
| 4:30 | Guest report with a written place      | Flag "No map point", Assign is disabled. Verify, then assign. Show a rejected report with its note.     |
| 5:15 | Assign page                            | Ranked technicians: availability, distance, workload; double-booking protection (409 on a stale click). |
| 6:00 | Technician on Android                  | Job, directions, on the way, arrived, working, resolve with an outcome note.                            |
| 6:45 | Customer tracking, analytics           | Timeline and map; stage times and arrival distance.                                                     |
| 7:15 | Terminal: `npm run check`, integration | 610 unit and 159 integration tests; the isolated test database guard.                                   |
| 7:50 | Limits                                 | SMS only through a phone gateway (deployed app logs), invented data, fixed matching rules.              |
