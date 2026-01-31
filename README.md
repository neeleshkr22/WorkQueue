# WorkQueue

A Distributed Background Task Processing System written in **TypeScript**, using **Redis** for job queuing.

## High Level Overview

![overview](WorkQueue.png)

---

## What's the Need for This?

This system handles background task processing to **improve user experience**.

**Example:** When a user signs up and you need to send a welcome email:
- ❌ **Without WorkQueue:** User waits 2-3 seconds for email to send
- ✅ **With WorkQueue:** User gets instant response, email sends in background

**This is modular** — add any type of job (emails, image processing, PDFs, notifications, etc.)

---

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│    Producer     │────▶│     Redis       │────▶│     Worker      │
│   (Port 8080)   │     │   (Port 6379)   │     │   (Port 8081)   │
│   Enqueue API   │     │   Job Queue     │     │  Process Jobs   │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

**Three Queues in Redis:**
- `work_queue` - Pending tasks
- `work_queue:processing` - Tasks being processed
- `work_queue:dead_letter` - Failed tasks (after all retries)

---

## Quick Start

### Prerequisites
- Node.js 18+
- Docker (for Redis)

### 1. Install Dependencies

```bash
cd typescript
npm install
```

### 2. Start Redis

```bash
docker run -d -p 6379:6379 --name workqueue-redis redis:alpine
```

### 3. Start Producer (Terminal 1)

```bash
cd typescript
npx ts-node --transpile-only src/producer/index.ts
```

### 4. Start Worker (Terminal 2)

```bash
cd typescript
npx ts-node --transpile-only src/worker/index.ts
```

---

## 🧪 Testing with Postman

### Setup
1. Open Postman
2. Create a new **Collection** called "WorkQueue"

---

### Test 1: Send Email Task

**Request:**
- **Method:** `POST`
- **URL:** `http://localhost:8080/enqueue`
- **Headers:** 
  - `Content-Type: application/json`
- **Body (raw JSON):**

```json
{
    "type": "send_email",
    "retries": 3,
    "payload": {
        "to": "user@example.com",
        "subject": "Welcome to WorkQueue!",
        "body": "Thanks for signing up."
    }
}
```

**Expected Response:**
```json
{
    "success": true,
    "message": "Task enqueued successfully: send_email",
    "task": {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "type": "send_email",
        "createdAt": "2024-01-15T10:30:00.000Z"
    }
}
```

![Postman Example](image.png)

---

### Test 2: Resize Image Task

**Request:**
- **Method:** `POST`
- **URL:** `http://localhost:8080/enqueue`
- **Body:**

```json
{
    "type": "resize_image",
    "retries": 2,
    "payload": {
        "imageUrl": "https://example.com/photo.jpg",
        "new_x": 800,
        "new_y": 600
    }
}
```

---

### Test 3: Generate PDF Task

**Request:**
- **Method:** `POST`
- **URL:** `http://localhost:8080/enqueue`
- **Body:**

```json
{
    "type": "generate_pdf",
    "retries": 3,
    "payload": {
        "templateId": "invoice",
        "filename": "invoice_001.pdf",
        "data": {
            "customerName": "John Doe",
            "amount": 150.00
        }
    }
}
```

---

### Test 4: Batch Enqueue (Multiple Tasks)

**Request:**
- **Method:** `POST`
- **URL:** `http://localhost:8080/enqueue/batch`
- **Body:**

```json
{
    "tasks": [
        {
            "type": "send_email",
            "payload": { "to": "user1@example.com", "subject": "Hello 1" }
        },
        {
            "type": "send_sms",
            "payload": { "phoneNumber": "+1234567890", "message": "Your code is 1234" }
        },
        {
            "type": "push_notification",
            "payload": { "userId": "user123", "title": "New Message", "body": "You have a new message" }
        }
    ]
}
```

---

### Test 5: Check Queue Stats

**Request:**
- **Method:** `GET`
- **URL:** `http://localhost:8080/queue/stats`

**Response:**
```json
{
    "success": true,
    "stats": {
        "queueLength": 5,
        "processingLength": 1,
        "deadLetterLength": 0
    }
}
```

---

### Test 6: Get Worker Metrics

**Request:**
- **Method:** `GET`
- **URL:** `http://localhost:8081/metrics`

**Response:**
```json
{
    "success": true,
    "metrics": {
        "total_jobs_in_queue": 3,
        "jobs_processing": 1,
        "jobs_done": 150,
        "jobs_failed": 2,
        "jobs_in_dead_letter": 1,
        "uptime_ms": 3600000,
        "last_updated": "2024-01-15T10:30:00.000Z"
    }
}
```

---

### Test 7: Health Check

**Producer Health:**
- **Method:** `GET`
- **URL:** `http://localhost:8080/health`

**Worker Health:**
- **Method:** `GET`
- **URL:** `http://localhost:8081/health`

---

### Test 8: View Dead Letter Queue

**Request:**
- **Method:** `GET`
- **URL:** `http://localhost:8081/dead-letter`

---

### Test 9: Retry Failed Tasks

**Request:**
- **Method:** `POST`
- **URL:** `http://localhost:8081/dead-letter/retry`

---

## Supported Task Types

| Type | Description | Payload Fields |
|------|-------------|----------------|
| `send_email` | Send email | `to`, `subject`, `body`, `cc`, `bcc` |
| `resize_image` | Resize image | `imageUrl`, `new_x`, `new_y`, `format` |
| `generate_pdf` | Generate PDF | `templateId`, `filename`, `data` |
| `send_sms` | Send SMS | `phoneNumber`, `message` |
| `push_notification` | Push notification | `userId`, `title`, `body` |
| `data_export` | Export data | `format`, `filters`, `destination` |

---

## API Reference

### Producer Endpoints (Port 8080)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/enqueue` | Add single task to queue |
| `POST` | `/enqueue/batch` | Add multiple tasks at once |
| `GET` | `/queue/stats` | Get queue statistics |
| `GET` | `/queue/peek` | Preview tasks without removing |
| `DELETE` | `/queue?confirm=true` | Clear entire queue |
| `GET` | `/health` | Health check |

### Worker Endpoints (Port 8081)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/metrics` | Get worker metrics |
| `GET` | `/task-types` | List supported task types |
| `GET` | `/dead-letter` | View failed tasks |
| `POST` | `/dead-letter/retry` | Retry all failed tasks |
| `DELETE` | `/dead-letter?confirm=true` | Clear dead letter queue |
| `GET` | `/health` | Health check |

---

## Project Structure

```
typescript/
├── src/
│   ├── common/           # Shared code
│   │   ├── config/       # Environment config
│   │   ├── redis/        # Redis connection
│   │   ├── types/        # TypeScript interfaces
│   │   └── utils/        # Utility functions
│   ├── producer/         # Producer service (API)
│   │   ├── routes/       # Express routes
│   │   ├── services/     # Queue service
│   │   └── index.ts      # Entry point
│   └── worker/           # Worker service
│       ├── handlers/     # Task handlers
│       ├── routes/       # API routes
│       ├── services/     # Worker logic
│       └── index.ts      # Entry point
├── package.json
├── tsconfig.json
└── docker-compose.yml
```

---

## Docker Deployment

```bash
cd typescript
docker-compose up -d
```

This starts:
- Redis on port 6379
- Producer on port 8080
- Worker on port 8081

---

## Adding Custom Task Handlers

1. Create handler in `src/worker/handlers/taskHandlers.ts`:

```typescript
export class MyCustomHandler implements TaskHandler {
  type = 'my_custom_task';

  async execute(task: Task): Promise<void> {
    const { myField } = task.payload;
    console.log(`Processing: ${myField}`);
    // Your logic here
  }
}
```

2. Add to `defaultHandlers` array in the same file.

---

## Screenshots

![Producer Response](image-1.png)

![Worker Logs](image-2.png)

---

## License

MIT
