const { db } = require('../../config/db');

const createAlertStatement = db.prepare(`
  INSERT OR IGNORE INTO alerts (document_id, message, status, created_at)
  VALUES (?, ?, 'new', CURRENT_TIMESTAMP)
`);
const listAlertsStatement = db.prepare(`
  SELECT alerts.*, documents.title, documents.detail_url, documents.pdf_url, documents.published_at, documents.matched_keywords
  FROM alerts
  INNER JOIN documents ON documents.id = alerts.document_id
  ORDER BY CASE alerts.status WHEN 'new' THEN 0 ELSE 1 END, datetime(alerts.created_at) DESC
`);
const markSeenStatement = db.prepare(`UPDATE alerts SET status = 'seen' WHERE id = ?`);
const latestScanStatement = db.prepare(`SELECT * FROM scan_runs ORDER BY id DESC LIMIT 1`);
const createScanRunStatement = db.prepare(`
  INSERT INTO scan_runs (started_at, status, new_count, relevant_count)
  VALUES (?, 'running', 0, 0)
`);
const finishScanRunStatement = db.prepare(`
  UPDATE scan_runs
  SET finished_at = ?, status = ?, new_count = ?, relevant_count = ?, error_message = ?
  WHERE id = ?
`);

const createAlert = (documentId, message) => createAlertStatement.run(documentId, message);
const listAlerts = () => listAlertsStatement.all();
const markAlertAsSeen = (id) => markSeenStatement.run(id);
const getLatestScanRun = () => latestScanStatement.get();
const createScanRun = (startedAt) => createScanRunStatement.run(startedAt).lastInsertRowid;
const finishScanRun = ({ id, finishedAt, status, newCount, relevantCount, errorMessage = null }) =>
  finishScanRunStatement.run(finishedAt, status, newCount, relevantCount, errorMessage, id);

module.exports = { createAlert, listAlerts, markAlertAsSeen, getLatestScanRun, createScanRun, finishScanRun };
