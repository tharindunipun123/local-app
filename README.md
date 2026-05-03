# LOCAL APP - Sri Lanka's First Fintech Super-Application

A comprehensive fintech platform built for Sri Lanka, featuring digital wallet, events, landmarks, loyalty programs, lottery, matrimonial services, and more.

## Architecture

- **Frontend**: Next.js 16+ with App Router, Tailwind CSS v4, React
- **Backend**: Node.js + Express.js REST API
- **Database**: MongoDB with Mongoose ODM

## Project Structure

```
local-app/
├── backend/           # Express.js API server
│   ├── src/
│   │   ├── config/    # Database configuration
│   │   ├── middleware/ # Auth, validation middleware
│   │   ├── models/    # MongoDB/Mongoose models
│   │   ├── routes/    # API route handlers
│   │   └── server.js  # Entry point
│   └── package.json
├── frontend/          # Next.js web application
│   ├── src/
│   │   ├── app/       # App Router pages
│   │   ├── components/# Reusable components
│   │   ├── context/   # React context providers
│   │   └── lib/       # Utilities (API client)
│   └── package.json
└── README.md
```

## Features

### Phase 1 (Implemented)
- **User Management**: Registration, login, JWT auth, KYC verification
- **Digital Wallet**: Cash balance, loyalty points, bonus points, deposits, P2P transfers
- **Events**: Create, browse, RSVP, category filtering, geo-search
- **Landmarks & Attractions**: Browse, review, nearby events
- **Vendor Portal**: Business profiles, loyalty programs, point grants
- **Lottery System**: Ticket purchases with loyalty points, cryptographic draws
- **Matrimonial**: Profile creation, browsing with filters, profile unlocking
- **Chat**: Group conversations, direct messages
- **Notifications**: Real-time notifications with read tracking
- **Admin Panel**: Dashboard KPIs, event/KYC/vendor moderation, user management
- **Promo Codes**: Redeemable promotional codes

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### Backend Setup
```bash
cd backend
cp .env.example .env  # Configure your environment variables
npm install
npm run dev           # Starts on port 5000
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev           # Starts on port 3000
```

### Environment Variables

Backend `.env`:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/localapp
JWT_SECRET=your-jwt-secret
JWT_REFRESH_SECRET=your-refresh-secret
FRONTEND_URL=http://localhost:3000
```

Frontend `.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

## API Endpoints

All API responses follow the envelope format:
```json
{
  "success": true,
  "data": {},
  "message": "Success",
  "error_code": null,
  "pagination": { "page": 1, "limit": 20, "total": 100, "total_pages": 5 },
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

### Auth
- `POST /api/v1/auth/register` - Register user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/logout` - Logout
- `POST /api/v1/auth/refresh` - Refresh JWT tokens
- `POST /api/v1/auth/kyc/submit` - Submit KYC

### Events
- `GET /api/v1/events` - List events
- `POST /api/v1/events` - Create event
- `GET /api/v1/events/:id` - Get event detail
- `POST /api/v1/events/:id/attend` - RSVP to event

### Wallet
- `GET /api/v1/wallet/balance` - Get wallet balance
- `POST /api/v1/wallet/deposit` - Deposit funds (2.5% fee)
- `POST /api/v1/wallet/transfer` - P2P transfer
- `GET /api/v1/wallet/transactions` - Transaction history

### And more...
See the SRS document for complete API documentation.

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Frontend Framework | Next.js 16 (App Router) |
| Styling | Tailwind CSS v4 |
| Backend Framework | Express.js |
| Database | MongoDB + Mongoose |
| Authentication | JWT (HttpOnly cookies) |
| Password Hashing | bcryptjs (cost 12) |
| Validation | express-validator |
| HTTP Client | axios |
| Notifications | react-hot-toast |
| Icons | react-icons (Feather) |

## License

Private - All rights reserved.
