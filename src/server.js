const app = require('./app');
const { initializeDatabase } = require('./config/db');
const { startScheduler } = require('./modules/scheduler/scanScheduler');

const PORT = process.env.PORT || 3000;

initializeDatabase();
startScheduler();

app.listen(PORT, () => {
  console.log(`Servidor iniciado en http://localhost:${PORT}`);
});
