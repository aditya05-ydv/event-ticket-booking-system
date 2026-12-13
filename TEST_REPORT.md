# Evently — Test Report

## 1. Overview

Evently is a full-stack Event Ticket Booking System developed
for the Incubyte Software Craftsperson Apprentice assessment.

This report documents automated testing, code coverage,
manual verification, and known limitations.

- Test date: 13 December 2026
- Testing framework: Vitest
- Coverage provider: V8
- API testing: Supertest
- Frontend testing: React Testing Library and User Event
- Database: MongoDB Atlas
- Runtime: Node.js v22.13.0

## 2. Automated Test Results

| Module | Test Files | Passed | Failed |
|---|---:|---:|---:|
| Backend | 5 | 114 | 0 |
| Frontend | 11 | 73 | 0 |
| Total | 16 | 187 | 0 |

**Overall pass rate: 100%**

All 187 automated tests passed in the final verified runs.

## 3. Backend Test Results

| Test File | Passed | Failed |
|---|---:|---:|
| jwt.test.ts | 6 | 0 |
| app.test.ts | 7 | 0 |
| auth.test.ts | 16 | 0 |
| events.test.ts | 38 | 0 |
| bookings.test.ts | 47 | 0 |
| Total | 114 | 0 |

### Backend Scenarios Covered

#### Authentication and Security

- Successful user registration.
- Duplicate email rejection.
- Invalid registration data.
- Password hashing.
- Successful login.
- Incorrect password rejection.
- JWT generation and verification.
- Invalid and expired token rejection.
- Protected API access.
- Role-based authorization.
- Rejection of tokens belonging to deleted users.

#### Event Management

- Admin event creation.
- Unique event code enforcement.
- Event input validation.
- Upcoming event listing.
- Search by name, venue and category.
- Search by price and date range.
- Combined search filters.
- Invalid search filter rejection.
- Literal handling of regular expression characters.
- Event updates and deletion.
- Adding available seats.
- Concurrent seat additions.
- Monetary precision validation.

#### Ticket Booking

- Successful ticket booking.
- Correct seat deduction.
- Invalid ticket quantity rejection.
- Insufficient seat rejection.
- Sold-out event restrictions.
- Past-event booking restrictions.
- Concurrent booking protection.
- Prevention of overbooking.
- Historical ticket price preservation.
- Accurate decimal price calculation.
- Transaction rollback on booking failures.
- Prevention of unsafe monetary totals.

#### Booking Cancellation

- Successful cancellation.
- Restoration of available seats.
- Booking ownership enforcement.
- Prevention of cancellation after an event starts.
- Prevention of repeated cancellation.
- Concurrent cancellation protection.
- Seat inventory overflow protection.

#### Booking History and Data Integrity

- Retrieval of authenticated user's bookings.
- Event information in booking history.
- Reverse chronological booking history.
- Preservation of cancelled booking records.
- Prevention of deletion of events with booking history.
- Prevention of orphaned bookings during concurrent operations.

## 4. Frontend Test Results

| Test File | Passed | Failed |
|---|---:|---:|
| App.test.tsx | 1 | 0 |
| AuthProvider.test.tsx | 5 | 0 |
| ProtectedRoute.test.tsx | 5 | 0 |
| Navbar.test.tsx | 5 | 0 |
| api.test.ts | 4 | 0 |
| LoginPage.test.tsx | 3 | 0 |
| RegisterPage.test.tsx | 3 | 0 |
| EventsDashboard.test.tsx | 22 | 0 |
| MyBookings.test.tsx | 9 | 0 |
| AdminDashboard.test.tsx | 11 | 0 |
| EventDetailsModal.test.tsx | 5 | 0 |
| Total | 73 | 0 |

### Frontend Scenarios Covered

- Registration and login forms.
- Authentication error handling.
- Session management and logout.
- Protected route navigation.
- Administrator access restrictions.
- Upcoming event display.
- Category and name-based search.
- Advanced event filters.
- Date and price range validation.
- Ticket quantity validation.
- Successful booking and inventory refresh.
- Sold-out and started-event restrictions.
- Booking history display.
- Cancellation confirmation.
- Preservation of bookings when cancellation is dismissed.
- Cancellation success and error handling.
- Admin event creation, editing, deletion and seat additions.
- Event details modal rendering.
- Event details modal close and booking actions.

## 5. Code Coverage

Coverage was generated using the Vitest V8 coverage provider.

### Overall Coverage

| Metric | Backend | Frontend |
|---|---:|---:|
| Statements | 88.82% | 81.84% |
| Branches | 85.11% | 83.94% |
| Functions | 100.00% | 71.06% |
| Lines | 88.82% | 84.57% |
These percentages represent files included in the generated
coverage reports.

### Footer Integration and Regression Testing

- Added a responsive footer with event categories and role-based navigation.
- Updated existing test selectors to distinguish between navbar and footer elements.
- All 73 frontend tests passed after integration.
- Footer coverage: 100% statements, 75% branches, 100% functions and 100% lines.
- Frontend linting and production build passed successfully.
- No React act() warnings were reported in the final test run.


### Backend Line Coverage

| Module | Coverage |
|---|---:|
| Database models | 100.00% |
| Validators | 100.00% |
| Authentication service | 100.00% |
| Monetary calculations | 100.00% |
| Booking service | 93.47% |
| Authentication middleware | 89.28% |
| Event service | 86.95% |

### Frontend Line Coverage

| Module | Coverage |
|---|---:|
| App | 100.00% |
| ProtectedRoute | 100.00% |
| API service | 100.00% |
| MyBookings | 90.32% |
| TicketBooking | 90.00% |
| EventsDashboard | 89.87% |
| AdminDashboard | 82.24% |
| Navbar | 81.08% |
| EventDetailsModal | 77.77% |
| FeaturedCarousel | 64.00% |
| FeaturedEvents | 60.86% |

Additional regression tests improved EventDetailsModal line
coverage from 3.70% to 77.77%.

Overall frontend line coverage improved from 80.61% to 84.45%.

## 6. Manual Functional Verification

Manual testing was performed against the running frontend,
backend API and MongoDB database.

| Scenario | Result |
|---|---|
| User registration | Passed |
| User login and logout | Passed |
| Demo event database seeding | Passed |
| Upcoming event display | Passed |
| Category navigation | Passed |
| Category-specific banners | Passed |
| Ticket booking | Passed |
| Booking history display | Passed |
| Cancellation confirmation popup | Passed |
| Keep Booking action | Passed |
| Confirmed booking cancellation | Passed |
| Admin account promotion | Passed |
| Admin dashboard access | Passed |
| Admin event creation | Passed |
| Admin event editing | Passed |
| Admin seat additions | Passed |
| Admin event deletion | Passed |
| Unauthenticated admin access restriction | Passed |
| Normal user admin access restriction | Passed |

Chrome mobile device emulation was also used to inspect
the responsive layout and guide navigation improvements.
This was not an exhaustive cross-device compatibility test.

## 7. Code Quality and Build Verification

| Check | Result |
|---|---|
| Backend TypeScript build | Passed |
| Frontend TypeScript and Vite build | Passed |
| Frontend ESLint | Passed |
| ESLint errors | 0 |
| ESLint warnings | 0 |
| React test warnings in final frontend run | 0 |

The generated coverage directory is excluded from ESLint
because it contains automatically generated report files.

## 8. Reproducing the Tests

Configure the environment variables as described in README.md
and install the dependencies before running the test suites.

### Backend Tests

From the project root:

```bash
cd backend
npm ci
npm test
```

### Backend Coverage

```bash
npx vitest run --coverage --testTimeout=30000 --hookTimeout=30000
```

Backend integration tests require access to a MongoDB
deployment supporting transactions, such as MongoDB Atlas.

The tests use isolated test databases rather than the main
application database.

### Frontend Tests

From the project root:

```bash
cd frontend
npm ci
npm test
```

### Frontend Coverage

```bash
npx vitest run --coverage
```

### Frontend Lint

```bash
npm run lint
```

### Production Builds

Run the following command separately inside the backend
and frontend directories:

```bash
npm run build
```

### HTML Coverage Reports

The generated coverage reports can be opened locally:

- `backend/coverage/index.html`
- `frontend/coverage/index.html`

Coverage directories are generated locally and are excluded
from Git version control.

## 9. Test-Driven Development Approach

The core backend and frontend functionality was developed
incrementally using a test-driven development approach.

The development process included:

1. RED: Writing tests for the expected behaviour.
2. GREEN: Implementing functionality to satisfy those tests.
3. REFACTOR: Improving structure while preserving behaviour.
4. REGRESSION: Rerunning existing tests after changes.

The Git history records the incremental development process.

Later visual improvements were implemented first, followed
by regression tests and updates to existing UI tests.
These are distinguished from the earlier test-first work.

## 10. Testing Observations

### Database Persistence Failure

The backend suite intentionally simulates a MongoDB booking
insertion failure to verify transaction rollback.

The expected MongoServerError log appears during this test.
The test passes because the deducted seats are restored
and the failed booking does not persist.

### Coverage Execution Timeouts

An initial backend coverage run encountered test timeouts
while communicating with MongoDB.

The coverage suite was rerun with 30-second test and hook
timeouts. All 114 backend tests subsequently passed without
changing the business logic or test assertions.

### Frontend Regression Testing

The frontend redesign introduced additional event cards
and a cancellation confirmation popup.

Existing tests were updated to target the intended UI
elements and interact with the confirmation popup.

Additional tests were written for accidental cancellation
prevention and the event details modal.

## 11. Known Limitations and Future Testing

- Some defensive error-handling branches remain uncovered.
- Carousel navigation and promotional image interactions
  have lower coverage than core booking functionality.
- External promotional images depend on network availability.
- Native dialog methods are mocked in component tests.
- Dedicated browser-based end-to-end tests are not included.
- Comprehensive cross-browser and device testing is pending.
- Google OAuth, password recovery and email verification
  are outside the current assessment scope.
- Load testing and large-scale performance benchmarks
  have not been performed.

## 12. Conclusion

The final verified test results demonstrate that Evently
implements and tests the core requirements of the
Event Ticket Booking System assessment.

- Total automated tests: 187
- Passed: 187
- Failed: 0
- Backend line coverage: 88.82%
- Frontend line coverage: 84.45%
- Frontend lint errors and warnings: 0
- Backend and frontend production builds: Passed

The application includes additional safeguards for
concurrent bookings, transaction rollback, monetary
precision, authorization and cancellation integrity.