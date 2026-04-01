const cron = require('node-cron');
const { runScan } = require('../documents/documents.service');

const DEFAULT_CRON = process.env.SCAN_CRON || '0 */6 * * *';

const startScheduler = () => {
  cron.schedule(DEFAULT_CRON, async () => {
    try {
      await runScan();
    } catch (error) {
      console.error('Scan error:', error.message);
    }
  });
};

module.exports = { startScheduler, DEFAULT_CRON };
