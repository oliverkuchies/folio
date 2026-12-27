---
title: Sentry Observability
organisation: SafetyCulture
publishDate: 2026-11-22 00:00:00
description: |
  I took ownership of our organisation's frontend observability strategy using Sentry.
---

### Overview
Observability is a must-have for every web application, but it is often left to last due to the ever-expanding needs of a product.

In this project, I took ownership of frontend observability across numerous teams. It was quite challenging, but it paid off.

### Scope of Work
The scope of this project included:

- Getting buy-in from teams and managers to integrate Sentry into their projects.
- Allowing customer support to easily identify a customer's encountered issue through the use of error codes.
- Hooking into each micro-frontend and preventing leaks between the MFEs.
- Preventing the "boy who cries wolf" effect from spammy observability.
- Alerting teams during critical errors.

I managed this entirely end to end, and as a result, engineers and support are now able to easily identify when a customer has an error and whether that error is critical or just noise.

### Reducing Alert Fatigue
By nature, spammy errors can result in a "boy who cries wolf" effect that compounds over time. I addressed this by creating a filtering mechanism within our codebase to ensure errors could be easily maintained over time.

### Outcome
As a result, critical errors are now surfaced and customer escalations are linked to these errors. Escalation management is far easier, and response times to errors are expedient.