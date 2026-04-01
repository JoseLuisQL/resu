const { listAlerts, markAlertAsSeen } = require('./alerts.repository');

const getAlerts = () => listAlerts();
const markSeen = (id) => markAlertAsSeen(id);

module.exports = { getAlerts, markSeen };
