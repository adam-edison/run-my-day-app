export const CREATE_HAND_TEST_TABLES = `
  CREATE TABLE IF NOT EXISTS hand_tests (
    ticket_number INTEGER PRIMARY KEY,
    needs_app INTEGER NOT NULL,
    revision INTEGER NOT NULL,
    submitted_revision INTEGER,
    submission TEXT,
    app TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS hand_test_revisions (
    ticket_number INTEGER NOT NULL,
    revision INTEGER NOT NULL,
    content TEXT NOT NULL,
    revised_at TEXT NOT NULL,
    PRIMARY KEY (ticket_number, revision)
  );
  CREATE TABLE IF NOT EXISTS hand_test_entries (
    ticket_number INTEGER NOT NULL,
    case_key TEXT NOT NULL,
    result TEXT,
    notes TEXT NOT NULL,
    is_sent INTEGER NOT NULL,
    passed_at TEXT,
    PRIMARY KEY (ticket_number, case_key)
  );
  CREATE TABLE IF NOT EXISTS hand_test_screenshots (
    file_name TEXT NOT NULL,
    ticket_number INTEGER NOT NULL,
    case_key TEXT NOT NULL,
    PRIMARY KEY (file_name, case_key)
  );
  CREATE TABLE IF NOT EXISTS open_pull_requests (
    ticket_number INTEGER PRIMARY KEY,
    number INTEGER NOT NULL,
    address TEXT NOT NULL,
    was_session_done INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pull_request_readiness (
    number INTEGER PRIMARY KEY,
    commit_id TEXT NOT NULL,
    readiness TEXT NOT NULL,
    is_told INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS stream_answers (
    ticket_number INTEGER PRIMARY KEY,
    question TEXT NOT NULL,
    text TEXT NOT NULL,
    answered_at TEXT NOT NULL,
    is_delivered INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS read_replies (
    ticket_number INTEGER PRIMARY KEY,
    read_until TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS stream_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_number INTEGER NOT NULL,
    text TEXT NOT NULL
  )
`;
