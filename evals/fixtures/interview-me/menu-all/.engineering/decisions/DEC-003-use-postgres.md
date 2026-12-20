# DEC-003: Use PostgreSQL for primary database

## Status
Accepted

## Date
2026-11-02

## Context
Teams, members and projects are relational data, and the app needs ACID transactions.

## Decision
Use PostgreSQL.

## Alternatives Considered

### MongoDB
- Rejected: our data is relational.

## Consequences
- Billing data, when it arrives, lives in PostgreSQL too.
