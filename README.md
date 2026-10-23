# MyChat

A lightweight chat app using Express and the Groq API.

## Features

- Simple web chat UI
- Express API backend
- Rate limiting
- Groq model integration via environment variables

## Setup

1. Install dependencies:
   npm install
2. Copy the example environment file:
   cp .env.example .env
3. Add your Groq API key to `.env`
4. Start the app:
   npm start

The app runs on http://localhost:3000

## Environment variables

- `GROQ_API_KEY`: Your Groq API key
- `MODEL`: Model name to use, for example `llama-3.3-70b-versatile`

## Notes

- `.env` is intentionally ignored and should never be committed
- Node modules and editor junk are also ignored
