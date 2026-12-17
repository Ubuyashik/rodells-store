import app, { ensureDatabaseReady } from './app.js';

const PORT = Number(process.env.PORT) || 4000;

async function start() {
  await ensureDatabaseReady();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Rodell's Store API connected to MongoDB and listening on http://127.0.0.1:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start MongoDB API server:', err);
  process.exit(1);
});
