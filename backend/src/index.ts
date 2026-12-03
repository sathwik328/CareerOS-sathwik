import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { healthRouter } from './routes/health.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { studentsRouter } from './routes/students.routes.js';
import { discoverRouter } from './routes/discover.routes.js';
import { roadmapRouter } from './routes/roadmap.routes.js';
import { learningRouter } from './routes/learning.routes.js';
import { projectsRouter } from './routes/projects.routes.js';
import { skillproofRouter } from './routes/skillproof.routes.js';
import { agentRouter } from './routes/agent.routes.js';
import { opportunitiesRouter } from './routes/opportunities.routes.js';
import { chaptersRouter } from './routes/chapters.routes.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '100kb' }));

app.use('/api', healthRouter);
app.use('/api', authRouter);
app.use('/api', studentsRouter);
app.use('/api', discoverRouter);
app.use('/api', roadmapRouter);
app.use('/api', learningRouter);
app.use('/api', projectsRouter);
app.use('/api', skillproofRouter);
app.use('/api', agentRouter);
app.use('/api', opportunitiesRouter);
app.use('/api', chaptersRouter);

app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`[CareerOS] Backend running on http://localhost:${env.PORT}`);
});
