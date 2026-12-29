# System Design: Reliable Shopify Webhook Processing

## Goal
When a Shopify store sends webhook events (like `orders/create` or `products/update`), we need a setup that receives them safely and processes them reliably—even if a downstream service is slow or temporarily down.

---

## Architecture Diagram

![Shopify Webhook Processing Architecture](./docs/shopify-webhook-architecture.png)



---

## 1. Receiving and Queueing Webhooks

Shopify expects a fast `2xx` response (within a few seconds). If we take too long or do heavy work inside the request, Shopify assumes it failed and keeps retrying. So the best approach is to accept the event quickly, save it, and handle the actual work in the background.

- **Verify the request:** When `POST /webhooks/shopify` is hit, the API first checks the `X-Shopify-Hmac-Sha256` signature against the raw request body and our webhook secret. Anything invalid gets rejected with `401`.
- **Save it first:** We pull out the key headers (`X-Shopify-Webhook-Id`, `X-Shopify-Topic`, `X-Shopify-Shop-Domain`) and save the raw payload into a `webhook_events` table/collection with status `received`. We put a **unique index on `webhookId`** so duplicates are caught immediately.
- **Push to a queue:** Once saved, we drop a small job (just the `eventId`, `topic`, and `shopDomain`) into a message queue like **Redis + BullMQ** or **AWS SQS**.
- **Respond fast:** Right after saving and queueing, we return **`200 OK`** to Shopify. The whole request stays under ~200 ms.

---

## 2. Handling Retries When Something Fails

A separate **background worker** picks up jobs from the queue and handles the heavy lifting—updating our database, syncing inventory/ERP, or sending notifications.

- **Temporary failures (timeouts, 5xx errors, brief downtime):**
  If a downstream service is down, the worker records the error and attempt count, and lets the queue retry with **exponential backoff and jitter** (for example: 1 min → 5 min → 15 min → 1 hr → 6 hr, up to 5 tries). Adding jitter keeps a bunch of failed jobs from hammering the service at the exact same second when it comes back up.
- **Permanent failures & max retries:**
  If a job fails due to bad data (`4xx`) or still fails after 5 retries, we move it to a **Dead-Letter Queue (DLQ)** and mark its DB status as `failed_dlq`. Nothing gets silently dropped—once the bug or outage is fixed, we can inspect those events and replay them.

---

## 3. Avoiding Duplicate Processing (Idempotency)

Shopify uses *at-least-once* delivery, which means the same webhook can occasionally show up twice (because of network hiccups or timeouts).

- **At the API level:** Because `webhookId` has a unique index in `webhook_events`, if the exact same webhook arrives again, the database rejects the duplicate insert. We don't push a second job to the queue—we just return `200 OK` so Shopify knows we already have it.
- **At the worker level:** Before doing any side effects (like creating an order or reducing stock), the worker updates the event status atomically (`received` → `processing` → `processed`). On the downstream side, we also guard using natural keys (like Shopify's `order_id` or checking `updated_at` for `products/update`) so an older delayed event can never overwrite newer data.

---

## 4. Monitoring and Alerting

To know right away if something breaks in production:

- **Queue backlog:** Alert if pending jobs pile up (e.g., > 500 waiting) or if the oldest unprocessed job is sitting for more than 10 minutes.
- **DLQ alerts:** Send an immediate Slack or email alert whenever the DLQ has even 1 message, so failed events get looked at quickly.
- **Error rates:** Watch for spikes in `401` HMAC failures (wrong secret or bad traffic) and downstream `5xx`/timeout errors.
- **Latency:** Track p95 response time on the webhook endpoint (to make sure we stay well under Shopify's timeout) and worker processing time per topic.
- **Clear logs:** Log `webhookId`, `topic`, `shopDomain`, and `attempt` on every step so we can easily trace any single order from arrival to completion.
- **Daily safety net:** Run a small scheduled job once a day to fetch recent orders/products from the Shopify Admin API and catch anything that might have been missed.