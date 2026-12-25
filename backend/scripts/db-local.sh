#!/usr/bin/env bash
#
# FlowDesk — local development PostgreSQL helper.
#
# Manages a *user-scoped* PostgreSQL cluster (no sudo, no system service) that
# lives entirely inside the project owner's home directory. This is the database
# referenced by DATABASE_URL in backend/.env.
#
# Usage:
#   scripts/db-local.sh start     # start the cluster (creates it on first run)
#   scripts/db-local.sh stop      # stop the cluster
#   scripts/db-local.sh restart   # stop then start
#   scripts/db-local.sh status    # show whether it is running
#   scripts/db-local.sh psql      # open a psql shell against flowdesk_dev
#
# Override any of the values below via environment variables, e.g.
#   PGPORT=5433 DATA_DIR=~/.flowdesk-pgdata scripts/db-local.sh start

set -euo pipefail

# --- Configuration ---------------------------------------------------------
PG_BIN="${PG_BIN:-/usr/lib/postgresql/18/bin}"
DATA_DIR="${DATA_DIR:-$HOME/.flowdesk-pgdata}"
PGPORT="${PGPORT:-5433}"
PGUSER="${PGUSER:-flowdesk}"
DB_NAME="${DB_NAME:-flowdesk_dev}"
LOG_FILE="${LOG_FILE:-$DATA_DIR/server.log}"

# --- Helpers ---------------------------------------------------------------
die() {
  echo "error: $*" >&2
  exit 1
}

require_binaries() {
  [ -x "$PG_BIN/pg_ctl" ] || die "pg_ctl not found at $PG_BIN. Set PG_BIN to your PostgreSQL bin directory."
  [ -x "$PG_BIN/psql" ] || die "psql not found at $PG_BIN. Set PG_BIN to your PostgreSQL bin directory."
}

init_cluster_if_needed() {
  if [ ! -s "$DATA_DIR/PG_VERSION" ]; then
    echo "Initialising a new PostgreSQL cluster at $DATA_DIR ..."
    mkdir -p "$DATA_DIR"
    "$PG_BIN/initdb" -D "$DATA_DIR" -U "$PGUSER" --auth=trust --encoding=UTF8 --locale=C >/dev/null
    echo "Cluster initialised."
  fi
}

ensure_database() {
  if ! "$PG_BIN/psql" -h 127.0.0.1 -p "$PGPORT" -U "$PGUSER" -d postgres -tAc \
    "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1; then
    echo "Creating database '$DB_NAME' ..."
    "$PG_BIN/createdb" -h 127.0.0.1 -p "$PGPORT" -U "$PGUSER" "$DB_NAME"
  fi
}

# --- Commands --------------------------------------------------------------
cmd_start() {
  require_binaries
  init_cluster_if_needed

  if "$PG_BIN/pg_ctl" -D "$DATA_DIR" status >/dev/null 2>&1; then
    echo "PostgreSQL is already running on port $PGPORT."
  else
    "$PG_BIN/pg_ctl" -D "$DATA_DIR" -l "$LOG_FILE" -o "-p $PGPORT -k /tmp" -w start
    echo "PostgreSQL started on port $PGPORT (log: $LOG_FILE)."
  fi

  ensure_database
  echo "Ready: postgresql://$PGUSER@127.0.0.1:$PGPORT/$DB_NAME"
}

cmd_stop() {
  require_binaries
  if "$PG_BIN/pg_ctl" -D "$DATA_DIR" status >/dev/null 2>&1; then
    "$PG_BIN/pg_ctl" -D "$DATA_DIR" -w stop
    echo "PostgreSQL stopped."
  else
    echo "PostgreSQL is not running."
  fi
}

cmd_status() {
  require_binaries
  if "$PG_BIN/pg_ctl" -D "$DATA_DIR" status >/dev/null 2>&1; then
    echo "PostgreSQL is running (data dir: $DATA_DIR, port: $PGPORT)."
  else
    echo "PostgreSQL is stopped."
  fi
}

cmd_psql() {
  require_binaries
  "$PG_BIN/psql" -h 127.0.0.1 -p "$PGPORT" -U "$PGUSER" -d "$DB_NAME"
}

case "${1:-}" in
  start)   cmd_start ;;
  stop)    cmd_stop ;;
  restart) cmd_stop; cmd_start ;;
  status)  cmd_status ;;
  psql)    cmd_psql ;;
  *)
    echo "Usage: $0 {start|stop|restart|status|psql}" >&2
    exit 1
    ;;
esac
