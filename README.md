# Order Management API

A simple REST API for managing orders built with Node.js, Express, and MongoDB. It supports creating, reading, updating, and cancelling orders, with API key auth on write routes, input validation, basic rate limiting, and idempotency support to prevent duplicate orders.

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express
- **Database:** MongoDB (Mongoose)
- **Validation:** Joi
- **Rate Limiting:** express-rate-limit
- **Testing:** Jest

## Getting Started

### Prerequisites

- Node.js (v18+)
- MongoDB running locally or a MongoDB Atlas connection string

### Local Setup

1. Clone the repo and install dependencies:
   ```bash
   git clone <your-repo-url>
   cd order-management-api
   npm install