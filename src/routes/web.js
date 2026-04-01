const express = require('express');
const { getDashboardData, listDocuments, runScan } = require('../modules/documents/documents.service');
const { getAlerts, markSeen } = require('../modules/alerts/alerts.service');
const { SOURCE_URL } = require('../modules/scraper/minsaScraper');

const router = express.Router();

router.get('/', (req, res) => {
  res.render('dashboard', {
    pageTitle: 'Dashboard',
    sourceUrl: SOURCE_URL,
    ...getDashboardData()
  });
});

router.get('/documents', (req, res) => {
  const query = req.query.q || '';
  const relevant =
    req.query.relevant === undefined || req.query.relevant === '' ? -1 : Number(req.query.relevant);

  res.render('documents', {
    pageTitle: 'Documentos',
    documents: listDocuments({ query, relevant }),
    query,
    relevant
  });
});

router.get('/alerts', (req, res) => {
  res.render('alerts', {
    pageTitle: 'Alertas',
    alerts: getAlerts()
  });
});

router.post('/alerts/:id/seen', (req, res) => {
  markSeen(req.params.id);
  res.redirect('/alerts');
});

router.post('/scan/run', async (req, res, next) => {
  try {
    await runScan();
    res.redirect('/');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
