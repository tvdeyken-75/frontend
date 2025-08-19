# Pocketbase React Authentication App

## Prerequisites
- Node.js (v18+)
- Pocketbase running locally

## Setup
1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure Pocketbase URL:
   - Open `src/services/pocketbase.js`
   - Update the URL to match your Pocketbase instance

4. Start the development server:
   ```bash
   npm run dev
   ```

## Features
- React frontend with Vite
- Pico.css for lightweight styling
- Pocketbase authentication
- Protected routes
- Login/Logout functionality

## Authentication
- Ensure you have a "users" collection in Pocketbase
- Create user accounts in the Pocketbase admin panel
