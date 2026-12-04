#!/usr/bin/env bash
# Database tests for the webinar migration on a LOCAL scratch Postgres (never a Supabase project).
#   PGHOST=127.0.0.1 PGPORT=5432 PGUSER=postgres npm run test:sql
set -euo pipefail
DB="${TEST_SQL_DB:-webinar_test_$$}"
psql -v ON_ERROR_STOP=1 -q -d postgres -c "create database $DB"
trap 'psql -q -d postgres -c "drop database if exists $DB" >/dev/null' EXIT
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f tests/sql/auth_stub.sql
for f in supabase/migrations/*.sql; do psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$f"; done
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f tests/sql/webinar_security.sql
