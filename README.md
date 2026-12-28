# MyChat

A small browser-based AI chat prototype built with JavaScript, Express and the Groq API. The browser provides a simple conversation interface, while the server sends chat requests to a configured Groq model.

## How it works

```text
Browser (HTML + JavaScript)
        |
        | POST /api/chat
        v
Node.js + Express server
        |
        | Chat completions request
        v
Groq API
```

- The browser keeps the conversation history for the current page session and sends recent messages.
- The server handles JSON requests and calls the Groq API.
- API credentials are configured through environment variables.
- The server validates chat requests and includes message size, request rate and upstream timeout limits.

## Project structure

```text
.
├── public/
│   ├── index.html
│   └── chat.js
├── test/
│   └── server.test.js
├── server.js
├── package.json
├── package-lock.json
├── .env.example
└── .gitignore
```

## Run locally

Requirements: Node.js 18 or newer (use an actively maintained release), npm, and a Groq API key.

```bash
git clone https://github.com/waseemrehman7/mychat.git
cd mychat
npm ci
cp .env.example .env
```

Open the new `.env` file in your editor. Set:

| Variable | Value |
| --- | --- |
| `GROQ_API_KEY` | Your Groq API key |
| `MODEL` | A chat-completion model available for your Groq account |

Never paste the actual key into the README or commit it to Git.

```bash
npm start
```

Open [127.0.0.1:3000](http://127.0.0.1:3000) in your browser. The server listens on the loopback address for local development.

## Checks

```bash
npm test
```

The automated tests use a synthetic response from a mocked API, so no personal credentials or paid API calls are required. They cover message validation and the chat route. A dependency check is also available with `npm audit --omit=dev`.

For a functional smoke test, start the server, open the page, and send a short test message. A live response requires a valid key and a supported model.

## Scope

This is a learning prototype, intended for local demonstration. It does not currently provide user accounts, persistent conversation storage, or a production deployment configuration. Do not expose it publicly until its security, usage limits and error handling have been reviewed.

## Repository maintainer

Waseem Ur Rehman
