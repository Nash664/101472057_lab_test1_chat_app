# Lab Test 1 Chat App

Real-time chat application with user authentication, room-based messaging,
private messaging, typing indicator, and MongoDB persistence.

## Features
- Signup and login with unique username
- Session stored in `localStorage`
- Join/leave predefined rooms
- Real-time room chat with typing indicator
- Private messages between users
- Message and user storage in MongoDB

## Tech Stack
- Backend: Express, Socket.io, Mongoose
- Frontend: HTML5, CSS, Bootstrap, jQuery, fetch
- Database: MongoDB

## Run Locally
1. Install dependencies:
   - `npm install`
2. Start MongoDB (or set `MONGO_URI`):
   - `mongodb://127.0.0.1:27017/lab_test1_chat_app`
3. Start server:
   - `npm start` (or `npm run dev`)
4. Open:
   - `http://localhost:3000/login`

## Run with Docker
1. Build and start:
   - `docker compose up --build`
2. Open:
   - `http://localhost:3000/login`

## Project Structure
- `server.js`: Express + Socket.io server
- `routes/auth.js`: signup/login API
- `models/*`: Mongoose schemas
- `view/*`: HTML pages
- `public/*`: client JS and CSS
