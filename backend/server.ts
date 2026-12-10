import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
dotenv.config({ path: path.resolve(__dirname, '.env') });

import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import passport from 'passport';
import { testConnection, syncDatabase } from './config/database';
import { setupAssociations } from './models/associations';
import JobService from './services/JobService';
import routes from './routes';
import cookieParser from 'cookie-parser';
import { initializeSocketServer } from './realtime/socketServer';
setupAssociations();
const rootDir = process.cwd(); 
const uploadsRoot = path.join(rootDir, 'uploads');
const uploadDirs = [
  uploadsRoot,
  path.join(uploadsRoot, 'avatars'),
  path.join(uploadsRoot, 'resumes'),
  path.join(uploadsRoot, 'company-logos')
];

uploadDirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`Created directory: ${dir}`);
  }
});

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);  
const HOST = process.env.HOST || '0.0.0.0';
const allowedOrigins = [
  'http://localhost:5173',
  'https://localhost',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({ 
  origin: allowedOrigins, 
  credentials: true 
}));


app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(cookieParser());
app.use(passport.initialize());
app.use('/uploads', express.static(uploadsRoot));
//console.log(`Serving static files from: ${uploadsRoot}`);

app.use('/api', routes);

app.get('/health', (_req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

const checkExpiredJobs = async () => {
  try {
    console.log('Checking for expired jobs...');
    const updatedCount = await JobService.checkAndUpdateExpiredJobs();
    if (updatedCount > 0) {
      console.log(`Sent ${updatedCount} expired jobs to review`);
    }
  } catch (error) {
    console.error('Error checking expired jobs:', error);
  }
};

const startServer = async () => {
  await testConnection();
  await syncDatabase(false);
  
  await checkExpiredJobs();
  
  const CHECK_INTERVAL = 6 * 60 * 60 * 1000; 
  setInterval(checkExpiredJobs, CHECK_INTERVAL);
  
  const httpServer = createServer(app);
  initializeSocketServer(httpServer, allowedOrigins as string[]);
  httpServer.listen(PORT, HOST, () => {
    console.log(` Server running on http://${HOST}:${PORT}`);
    console.log(`Expired jobs check interval: ${CHECK_INTERVAL / (60 * 60 * 1000)} hours`);
  });
};

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export { app, startServer };
