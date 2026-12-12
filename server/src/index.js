import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import apiRouter from './routes/api.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 8000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

app.use(cors({ origin: CORS_ORIGIN === '*' ? true : CORS_ORIGIN.split(',').map((s) => s.trim()) }));
app.use(express.json({ limit: '1mb' }));

app.get('/', (_req, res) => {
  res.json({
    name: 'Bachaav Buddy API',
    tagline: 'Together We Stay Safe.',
    location: 'Puri, Odisha, India',
    endpoints: '/api/v1/health',
  });
});

app.use('/api/v1', apiRouter);

app.use((err, _req, res, _next) => {
  console.error('[BachaavBuddy Server Error]', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`Bachaav Buddy API server listening on http://localhost:${PORT}`);
});
