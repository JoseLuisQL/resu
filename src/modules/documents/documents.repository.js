const { db } = require('../../config/db');

const insertDocumentStatement = db.prepare(`
  INSERT INTO documents (
    source_id, title, summary, published_at, detail_url, pdf_url, pdf_text, category,
    is_relevant, relevance_score, matched_keywords, created_at, updated_at
  ) VALUES (
    @sourceId, @title, @summary, @publishedAt, @detailUrl, @pdfUrl, @pdfText, @category,
    @isRelevant, @relevanceScore, @matchedKeywords, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
  )
`);

const updateDocumentStatement = db.prepare(`
  UPDATE documents
  SET title = @title,
      summary = @summary,
      published_at = @publishedAt,
      detail_url = @detailUrl,
      pdf_url = @pdfUrl,
      pdf_text = @pdfText,
      category = @category,
      is_relevant = @isRelevant,
      relevance_score = @relevanceScore,
      matched_keywords = @matchedKeywords,
      updated_at = CURRENT_TIMESTAMP
  WHERE source_id = @sourceId
`);

const findDocumentBySourceId = db.prepare('SELECT * FROM documents WHERE source_id = ?');
const listDocumentsStatement = db.prepare(`
  SELECT * FROM documents
  WHERE (@query = '' OR title LIKE @likeQuery OR summary LIKE @likeQuery OR matched_keywords LIKE @likeQuery)
    AND (@relevant = -1 OR is_relevant = @relevant)
  ORDER BY datetime(created_at) DESC
`);
const dashboardCountsStatement = db.prepare(`
  SELECT
    (SELECT COUNT(*) FROM documents) AS totalDocuments,
    (SELECT COUNT(*) FROM documents WHERE date(created_at) = date('now', 'localtime')) AS newToday,
    (SELECT COUNT(*) FROM documents WHERE is_relevant = 1) AS relevantDocuments,
    (SELECT COUNT(*) FROM alerts WHERE status = 'new') AS unreadAlerts
`);
const latestRelevantStatement = db.prepare(`
  SELECT * FROM documents WHERE is_relevant = 1 ORDER BY datetime(created_at) DESC LIMIT 5
`);

const saveDocument = (document) => {
  const payload = {
    ...document,
    isRelevant: document.isRelevant ? 1 : 0,
    matchedKeywords: JSON.stringify(document.matchedKeywords || [])
  };

  const existing = findDocumentBySourceId.get(document.sourceId);
  if (existing) {
    updateDocumentStatement.run(payload);
    return { id: existing.id, created: false };
  }

  const result = insertDocumentStatement.run(payload);
  return { id: result.lastInsertRowid, created: true };
};

const listDocuments = ({ query = '', relevant = -1 }) =>
  listDocumentsStatement.all({
    query,
    likeQuery: `%${query}%`,
    relevant
  });

const getDashboardStats = () => dashboardCountsStatement.get();
const listLatestRelevantDocuments = () => latestRelevantStatement.all();

module.exports = {
  saveDocument,
  listDocuments,
  getDashboardStats,
  listLatestRelevantDocuments,
  findDocumentBySourceId
};
