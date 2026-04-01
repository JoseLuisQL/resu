const express = require('express');
const { listDocuments } = require('../modules/documents/documents.service');
const { getAlerts } = require('../modules/alerts/alerts.service');

const router = express.Router();

router.get('/documents', (req, res) => {
  res.json(
    listDocuments({
      query: req.query.q || '',
      relevant: req.query.relevant ? Number(req.query.relevant) : -1
    })
  );
});

router.get('/alerts', (req, res) => {
  res.json(getAlerts());
});

module.exports = router;
