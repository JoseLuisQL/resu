const { classifyDocument } = require('../classifier/keywordClassifier');
const { downloadPdfText, scrapeLatestDocuments } = require('../scraper/minsaScraper');
const { saveDocument, listDocuments, getDashboardStats, listLatestRelevantDocuments } = require('./documents.repository');
const { createAlert, createScanRun, finishScanRun, getLatestScanRun } = require('../alerts/alerts.repository');

const buildAlertMessage = (title, matchedKeywords) =>
  `Se detecto un documento potencialmente relevante: ${title}. Coincidencias: ${matchedKeywords.join(', ')}`;

const runScan = async () => {
  const startedAt = new Date().toISOString();
  const scanRunId = createScanRun(startedAt);
  let newCount = 0;
  let relevantCount = 0;

  try {
    const documents = await scrapeLatestDocuments();

    for (const document of documents) {
      let pdfText = '';
      try {
        pdfText = await downloadPdfText(document.pdfUrl);
      } catch (error) {
        pdfText = '';
      }

      const classification = classifyDocument({
        title: document.title,
        summary: document.summary,
        pdfText
      });

      const result = saveDocument({
        ...document,
        pdfText,
        ...classification
      });

      if (result.created) {
        newCount += 1;
      }

      if (classification.isRelevant) {
        relevantCount += 1;
        createAlert(result.id, buildAlertMessage(document.title, classification.matchedKeywords));
      }
    }

    finishScanRun({
      id: scanRunId,
      finishedAt: new Date().toISOString(),
      status: 'success',
      newCount,
      relevantCount
    });

    return { newCount, relevantCount };
  } catch (error) {
    finishScanRun({
      id: scanRunId,
      finishedAt: new Date().toISOString(),
      status: 'error',
      newCount,
      relevantCount,
      errorMessage: error.message
    });
    throw error;
  }
};

const getDashboardData = () => ({
  stats: getDashboardStats(),
  latestRelevant: listLatestRelevantDocuments(),
  latestScan: getLatestScanRun()
});

module.exports = { runScan, listDocuments, getDashboardData };
