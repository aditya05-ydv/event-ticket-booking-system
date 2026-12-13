




# Evently — Event Ticket Booking System

A full-stack event ticket booking application developed for the Incubyte Software Craftsperson Apprenticeship assessment.

Evently allows users to discover upcoming events, search and filter events, book tickets, manage their bookings, and cancel eligible reservations. Administrators can create, update, and delete events and manage seat availability.

The application emphasizes test-driven development, secure authentication, data integrity, maintainable code, and a responsive user experience.

## Live Deployment

Evently is deployed and publicly accessible.

- **Live Application:** [Evently](https://event-ticket-booking-system-six-chi.vercel.app/)
- **Backend API:** https://event-ticket-booking-system-5m0x.onrender.com/api
- **API Health Check:** [Check Backend Status](https://event-ticket-booking-system-5m0x.onrender.com/api/health)

### Deployment Infrastructure

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas
- **Routing:** React Router with Vercel SPA rewrites
- **Security:** JWT authentication and configured CORS

The backend uses Render's free instance, so the first
request after inactivity may take 50 seconds or more.

Users can register an account to explore events,
book tickets, and manage their bookings.

---

## 1. Features

### User Features

- User registration and login.
- JWT-based authentication.
- Browse upcoming events.
- Explore concerts, conferences, sports, and theatre events.
- Search events by name and venue.
- Filter by category, date range, and ticket price range.
- View detailed event information.
- Select ticket quantities and book available seats.
- View personal booking history.
- Cancel eligible bookings with confirmation.
- Responsive desktop and mobile interfaces.

### Administrator Features

- Role-based administrator access.
- Create new events.
- Update existing event information.
- Delete eligible events.
- Add available seats.
- View event inventory and dashboard statistics.
- Prevent unauthorized access to administrative operations.

### Additional Features

- Featured event carousel.
- Category-specific event banners.
- Event details modal.
- Loading, empty, and error states.
- Responsive navigation and footer.
- Demo event seeding script.
- Transaction-based booking and cancellation.

---

## 2. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, HTML5, CSS3 |
| Styling | Tailwind CSS |
| Frontend Build Tool | Vite |
| Routing | React Router |
| Backend | Node.js, TypeScript, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JSON Web Tokens (JWT) |
| Password Security | bcryptjs |
| Validation | Zod |
| API Security | Helmet, CORS, Express Rate Limit |
| Backend Testing | Vitest, Supertest |
| Frontend Testing | Vitest, React Testing Library, jsdom |
| Code Coverage | Vitest V8 Coverage |
| Code Quality | ESLint, TypeScript |
| Version Control | Git, GitHub |

---

## 3. Application Architecture

Evently follows a client-server architecture with a React frontend, an Express REST API, and a persistent MongoDB database.

```text
React Frontend
      |
      | HTTP / JSON / JWT
      |
Express REST API
      |
Authentication and Authorization Middleware
      |
Request Validation
      |
Controllers and Business Services
      |
Mongoose Models
      |
MongoDB Atlas
```

### Backend Architecture

The backend separates routing, authentication, validation, business logic, and database operations.

This separation improves maintainability, makes business rules easier to test, and reduces coupling between application components.

### Frontend Architecture

The frontend is organized into reusable components, application pages, layouts, authentication utilities, and API services.

Authentication state is shared through React Context, and protected routes restrict access based on authentication status and user roles.

---

## 4. Project Structure

```text
event-ticket-booking-system/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── validators/
│   │   ├── utils/
│   │   ├── scripts/
│   │   ├── app.ts
│   │   ├── server.ts
│   │   └── API test files
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── auth/
│   │   ├── components/
│   │   ├── data/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   └── package.json
│
├── prompts/
├── screenshots/
├── .gitignore
├── README.md
└── TEST_REPORT.md
```

---

## 5. Getting Started

### Prerequisites

Before running the application, ensure that the following are installed or available:

- Node.js (22.13.0 or a compatible newer version)
- npm
- Git
- MongoDB Atlas account or a MongoDB replica set
- Internet connectivity for MongoDB Atlas and external event images

MongoDB must support transactions because booking and cancellation operations update multiple documents atomically.

### Clone the Repository

```bash
git clone https://github.com/aditya05-ydv/event-ticket-booking-system.git
cd event-ticket-booking-system
```

Repository access is required when cloning a private repository.

If the assessment is provided as a Git bundle, clone it instead:

```bash
git clone Aditya-Yadav.bundle event-ticket-booking-system
cd event-ticket-booking-system
```

### Backend Setup

Navigate to the backend directory:

```bash
cd backend
npm ci
```

Create an environment file from the provided example.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Linux or macOS:

```bash
cp .env.example .env
```

Configure the environment variables in `backend/.env`:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
FRONTEND_URL=http://localhost:5173
```

Replace the placeholder database URI with a valid MongoDB connection string.

Generate a secure JWT secret using:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Copy the generated value into `JWT_SECRET`.

Ensure that the MongoDB database user has appropriate permissions and that your IP address is authorized to access the Atlas cluster.

Start the backend development server:

```bash
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/health
```

Expected response:

```json
{
  "status": "ok"
}
```

### Frontend Setup

Open another terminal from the project root:

```bash
cd frontend
npm ci
```

Create the frontend environment file.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Linux or macOS:

```bash
cp .env.example .env
```

Configure `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

Open the application:

```text
http://localhost:5173
```

Both the backend and frontend servers must be running.

---

## 6. Demo Event Data

The application includes a seed script containing 20 demonstration events across four categories:

- Concerts
- Conferences
- Sports
- Theatre

From the backend directory, run:

```bash
npx tsx src/scripts/seed-events.ts
```

The script creates demonstration events with upcoming dates, ticket prices, venues, event codes, and available seats.

Existing seed events are preserved rather than overwritten, preventing duplicate event codes and accidental inventory resets.

Running the script again does not reset existing events or refresh their dates.

These events are fictional demonstrations and are not actual event listings.

---

## 7. User and Administrator Setup

### Regular User

1. Open the application.
2. Navigate to the registration page.
3. Create an account.
4. Log in using the registered credentials.
5. Browse events, book tickets, and manage bookings.

Newly registered accounts receive the regular user role by default.

### Administrator

Register an account through the application first.

From the backend directory, run:

```bash
npm run admin:promote -- admin@example.com
```

Replace `admin@example.com` with the email address of the registered account.

Log out and log in again after the promotion.

The administrator can then access:

```text
http://localhost:5173/admin
```

Administrator privileges cannot be assigned through public registration.

No default passwords or production credentials are included in the repository.

---

## 8. REST API Documentation

Base URL:

```text
http://localhost:5000/api
```

### Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a user |
| POST | `/auth/login` | Public | Authenticate and receive a JWT |

### Events

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/events` | Authenticated | List upcoming events |
| GET | `/events/search` | Authenticated | Search and filter events |
| POST | `/events` | Admin | Create an event |
| PUT | `/events/:id` | Admin | Update event details |
| DELETE | `/events/:id` | Admin | Delete an eligible event |
| POST | `/events/:id/add-seats` | Admin | Add available seats |

### Bookings

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/events/:id/book` | Authenticated | Book event tickets |
| GET | `/bookings/me` | Authenticated | Retrieve personal bookings |
| POST | `/bookings/:id/cancel` | Booking Owner | Cancel an eligible booking |

### Health Check

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | Check API availability |

### Authorization Header

Protected API requests require a valid JWT:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

### Example Registration Request

```json
{
  "name": "Demo User",
  "email": "demo@example.com",
  "password": "YOUR_SECURE_PASSWORD"
}
```

### Example Event Creation Request

```json
{
  "eventCode": "EVT-001",
  "name": "Music Festival",
  "venue": "Delhi Stadium",
  "category": "concert",
  "date": "2027-06-15T12:30:00.000Z",
  "ticketPrice": 999,
  "seatsAvailable": 200
}
```

Use a future event date when testing event creation and booking.

### Example Search Request

```http
GET /api/events/search?category=concert&venue=Delhi&maxPrice=2000
```

Supported search parameters:

| Parameter | Description |
|---|---|
| `name` | Event name |
| `venue` | Event venue |
| `category` | Event category |
| `minPrice` | Minimum ticket price |
| `maxPrice` | Maximum ticket price |
| `startDate` | Start of date range |
| `endDate` | End of date range |

### Example Ticket Booking Request

```json
{
  "tickets": 2
}
```

### Example Add Seats Request

```json
{
  "seats": 50
}
```

---

## 9. Business Rules and Data Integrity

### Event Management

- Each event has a unique database identifier and event code.
- Duplicate event codes are rejected.
- Event information is validated before persistence.
- Ticket prices cannot be negative.
- Available seat counts must be non-negative integers.
- Additional seats are managed through a dedicated endpoint.

### Ticket Booking

- Users must be authenticated to book tickets.
- Ticket quantities must be positive whole numbers.
- Requested quantities cannot exceed available seats.
- Sold-out events cannot be booked.
- Events that have already started cannot be booked.
- Successful bookings reduce available inventory.
- Booking records preserve the original purchase price.
- Booking records store the user, event, ticket quantity, total price, booking timestamp, and status.

### Booking Cancellation

- Only the owner of a booking can cancel it.
- Cancellation is permitted only before the event starts.
- Cancelled bookings remain available in booking history.
- Cancelling a booking restores the reserved seats.
- Duplicate cancellation cannot restore seats more than once.

### Concurrent Requests

Booking and cancellation operations use MongoDB transactions and conditional database updates.

This prevents concurrent requests from overselling inventory or restoring the same seats multiple times.

If a booking cannot be persisted, the corresponding inventory deduction is rolled back.

### Event Deletion

As an additional data integrity safeguard, events associated with existing booking history cannot be deleted.

This preserves both confirmed and cancelled booking records and prevents orphaned references.

### Monetary Calculations

Ticket prices are validated and monetary calculations use integer minor units to reduce floating-point rounding issues.

---

## 10. Security

The application implements the following security measures:

- Password hashing with bcryptjs.
- JWT-based authentication with token expiration.
- Role-based authorization.
- Protected event and booking endpoints.
- Booking ownership validation.
- Strict request validation with Zod.
- Authentication endpoint rate limiting.
- Helmet security middleware.
- Configurable CORS.
- Request body size limits.
- Escaped event search expressions.
- Generic responses for unexpected server errors.
- Environment variables for sensitive configuration.

Actual environment files are excluded from Git.

The repository contains `.env.example` files with configuration placeholders only.

---

## 11. Testing

The project uses Vitest for backend and frontend testing.

Backend API integration tests use Supertest and database-backed test scenarios.

Frontend tests use React Testing Library to verify user-facing behavior, authentication, routing, validation, and application interactions.

### Test Results

Latest verified results: December 13, 2026.

| Test Suite | Test Files | Passed | Failed |
|---|---:|---:|---:|
| Backend | 5 | 114 | 0 |
| Frontend | 11 | 73 | 0 |
| **Total** | **16** | **187** | **0** |

### Code Coverage

| Metric | Backend | Frontend |
|---|---:|---:|
| Statements | 88.82% | 81.84% |
| Branches | 85.11% | 83.94% |
| Functions | 100.00% | 71.06% |
| Lines | 88.82% | 84.57% |

Coverage percentages represent files included in the generated coverage reports.

### Backend Test Areas

- JWT generation and verification.
- API health and error handling.
- Registration and login.
- Authentication and authorization.
- Event creation and validation.
- Event search and filtering.
- Event updates and seat management.
- Ticket booking and inventory management.
- Historical booking price preservation.
- Concurrent booking protection.
- Booking transaction rollback.
- Booking ownership and cancellation.
- Concurrent cancellation protection.
- Event deletion safety.

### Frontend Test Areas

- Authentication context and session management.
- Protected routes.
- Registration and login.
- API request handling.
- Navigation.
- Event dashboard.
- Advanced search filters.
- Ticket quantity validation.
- Event details modal.
- Booking history.
- Booking cancellation.
- Administrator access restrictions.
- Administrative event management.

### Running Backend Tests

From the backend directory:

```bash
npm test
```

Generate the backend coverage report:

```bash
npx vitest run --coverage --testTimeout=30000 --hookTimeout=30000
```

The backend integration tests require access to a transaction-capable MongoDB database and permissions to manage isolated test databases.

Use a dedicated development or testing database, not a production database.

### Running Frontend Tests

From the frontend directory:

```bash
npm test -- --run
```

Generate the frontend coverage report:

```bash
npx vitest run --coverage
```

Run frontend linting:

```bash
npm run lint
```

### Production Builds

From the backend directory:

```bash
npm run build
```

From the frontend directory:

```bash
npm run build
```

Both production builds and frontend linting were verified successfully.

For the complete testing breakdown, coverage details, manual verification, and known testing limitations, see [TEST_REPORT.md](./TEST_REPORT.md).

---

## 12. Test-Driven Development Approach

The project was developed incrementally, with a strong emphasis on test-driven development for core backend business logic.

The development workflow followed the Red-Green-Refactor cycle:

1. **Red:** Write tests describing the expected behavior and observe failures.
2. **Green:** Implement the functionality required to make the tests pass.
3. **Refactor:** Improve code organization, readability, validation, and reliability while maintaining passing tests.

This approach was applied to core functionality including authentication, event management, ticket booking, cancellation, inventory management, and business rule enforcement.

Additional tests were introduced to cover edge cases, concurrent requests, and database failures.

Some later frontend design improvements and integration changes were followed by regression testing rather than strict test-first development. This distinction is intentional and reflects the actual development workflow.

Git commit history documents the incremental development process.

---

## 13. Application Screenshots

### Homepage

![Evently Homepage](./screenshots/home.png)

### Event Categories

![Event Categories](./screenshots/categories.png)

### Featured Events

![Featured Events](./screenshots/events.png)

### Advanced Search and Filters

![Search and Filters](./screenshots/filters.png)

### Event Details

![Event Details Modal](./screenshots/event-details.png)

### Ticket Booking

![Ticket Booking](./screenshots/booking.png)

### Login

![Login Page](./screenshots/login.png)

### Registration

![Registration Page](./screenshots/register.png)

### My Bookings

![My Bookings](./screenshots/my-bookings.png)

### Cancelled Booking

![Cancelled Booking](./screenshots/cancelled-booking.png)

### Administrator Dashboard

![Admin Dashboard](./screenshots/admin-dashboard.png)

### Mobile Responsive Design

<img src="./screenshots/mobile.png" alt="Mobile Responsive Dashboard" width="320" />

### Footer

![Evently Footer](./screenshots/footer.png)

---

## 14. Architectural Decisions and Trade-offs

### MongoDB Transactions

Transactions were chosen to maintain consistency between event inventory and booking records.

Although transactions introduce additional database requirements, they provide stronger protection against partial updates and concurrent booking failures.

### Historical Booking Prices

Booking prices are stored at the time of purchase rather than recalculated using the current event price.

This ensures that later changes to ticket prices do not alter previous booking totals.

### Protected Event Catalogue

Actual event data is retrieved through authenticated API endpoints, as required by the assessment.

Unauthenticated visitors can explore promotional categories and previews but must sign in to access the protected catalogue and booking functionality.

### Role-Based Administration

Administrative permissions are enforced at both the frontend and backend.

Frontend route protection improves the user experience, while backend authorization remains the actual security boundary.

### Session Storage

Authentication state is persisted using browser session storage.

This supports session continuity while keeping authentication state scoped to the browser tab session.

### Data Preservation

Cancelled bookings are retained rather than deleted to preserve booking history.

Events with associated booking records are protected from deletion to maintain referential integrity.

---

## 15. Known Limitations and Future Improvements

The current implementation focuses on the functional and technical requirements of the assessment.

Potential future improvements include:

- Payment gateway integration.
- Email verification and password recovery.
- Refresh tokens and server-side session revocation.
- Dedicated event image upload and management.
- Pagination for larger event catalogues.
- Administrative access to archived and past events.
- More comprehensive accessibility and keyboard navigation testing.
- Automated end-to-end browser testing.
- Load and performance testing.
- Continuous integration and deployment pipelines.

Event images are illustrative external images sourced from Pexels and require internet access.

The application does not process real payments or issue commercial event tickets.

---

## My AI Usage

### AI Tools Used

ChatGPT was used as an AI-assisted development and learning tool throughout this assessment.


### How I Used AI

I used ChatGPT during different stages of development, including:

- Understanding and breaking down the assessment requirements.
- Planning the application architecture and development workflow.
- Designing REST API endpoints and database schemas.
- Generating initial code and test implementations.
- Designing test cases for business rules and edge cases.
- Implementing authentication and role-based authorization.
- Exploring transaction-based booking and cancellation approaches.
- Debugging TypeScript, MongoDB, React, and testing issues.
- Improving code organization and validation.
- Developing responsive frontend components and layouts.
- Identifying potential security and data integrity issues.
- Reviewing automated test failures and coverage reports.
- Preparing project documentation and submission materials.

### My Development Workflow with AI

I followed an incremental, step-by-step development workflow
while working with ChatGPT.

Rather than generating the entire application in a single
step, I worked on individual features, files, and test cases.

For core backend functionality, I ran tests before
implementation, observed failures, implemented the required
functionality, and reran the tests.

I also executed commands locally, reviewed terminal output,
tested application functionality in the browser, and shared
errors with ChatGPT when debugging was required.

During development, I encountered several issues involving
database connectivity, TypeScript configuration, asynchronous
React testing, duplicate element selectors, and transaction
handling. These were investigated and resolved incrementally.

### Reflection on AI Usage

Using AI helped me accelerate development, explore alternative
solutions, and understand technical concepts more effectively.

One of the most valuable aspects was identifying edge cases
that could otherwise have been overlooked, particularly
concurrent bookings, transaction failures, duplicate
cancellations, and unauthorized operations.

However, AI-generated suggestions were not always immediately
correct. Some implementations required further debugging,
test corrections, and adjustments based on the actual
application behavior.

This reinforced the importance of validating AI-generated
code through automated tests, manual verification, and
careful review rather than assuming that generated code
is correct.

AI also helped improve the frontend design and documentation,
while the incremental workflow allowed me to observe how
individual changes affected the application.

My main learning from this assessment is that AI is most
effective when combined with software engineering practices
such as testing, debugging, incremental development, version
control, and critical thinking.

I consider AI a development partner rather than a replacement
for engineering judgment or personal responsibility.

### AI Co-authorship

AI-assisted development commits were created using the
following co-author trailer:

    Co-authored-by: ChatGPT <AI@users.noreply.github.com>

This provides transparency about AI involvement in the
development process.

### AI Conversation History

The `prompts/` directory is designated for the complete
AI conversation history used during this assessment.

Conversation records are to be included in accordance with
the assessment's AI usage policy, without summarization or
modification except for permitted redaction of credentials,
personal information, and local file paths.

---

## 17. Project Status

The core assessment functionality has been implemented
and tested.

| Verification | Result |
|---|---|
| Backend automated tests | 114/114 passed |
| Frontend automated tests | 73/73 passed |
| Total automated tests | 187/187 passed |
| Backend line coverage | 88.82% |
| Frontend line coverage | 84.57% |
| Frontend ESLint | Passed |
| Backend production build | Passed |
| Frontend production build | Passed |
| Persistent database integration | Verified |
| Responsive user interface | Implemented |
| Administrator functionality | Implemented |

---

## 18. Acknowledgements

- Incubyte for providing the assessment and the opportunity
  to demonstrate software craftsmanship.
- ChatGPT for AI-assisted development, debugging, testing,
  and documentation support.
- Pexels for illustrative event imagery.
- The open-source libraries and tools used throughout
  this project.

---

## 19. Author

**Aditya Yadav**

GitHub: [aditya05-ydv](https://github.com/aditya05-ydv)

Developed as part of the Incubyte Software Craftsperson
Apprenticeship assessment.

---

**Evently — Discover experiences. Create memories.**