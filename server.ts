import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import { config } from 'dotenv';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import expertRouter from './routes/expert';
import orderedSimulationRouter from './routes/orderedSimulation';
import notificationRouter from './routes/notification';
import simulationCategoryRouter from './routes/simulationCategory';
import userRouter from './routes/user';
import authRouter from './routes/authRoutes';
import simulationRouter from './routes/simulation';
import entityRouter from './routes/entity';
import { connectToDb } from './config/db';
import adminRouter from './routes/admin';
import complaintRouter from './routes/complaint';
import { setSocketInstance } from './services/socketService';
import simulationQuestionRoutes from "./routes/simulationQuestion";
import path from 'path';

import './jobs/emailReminderJob'
import './jobs/monthlyTaxReports'


config();

const app: Express = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

connectToDb();

app.get('/', (req: Request, res: Response) => {
  res.send('JobPrep API is running');
});

app.use('/api/expert', expertRouter);
app.use('/api/orderedSimulation',orderedSimulationRouter );
app.use('/api/notification', notificationRouter);
app.use('/api/user', userRouter);
app.use("/api/auth", authRouter);
app.use("/api/entity", entityRouter);
app.use("/api/admin", adminRouter);
app.use('/api/complaints', complaintRouter);
app.use('/api/simulation', simulationRouter);
app.use('/api/simulationCategory',simulationCategoryRouter);
app.use('/api/simulations', simulationRouter);
app.use("/api/questions", simulationQuestionRoutes);


app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
//זה היה לפני ששיניתי
// const port: number = parseInt(process.env.PORT!, 10);
//השינוי שלי:
const PORT = Number(process.env.PORT) || 3000;
const httpServer = createServer(app);

const io = new SocketIOServer(httpServer, {
  cors: { origin: '*', },
});

setSocketInstance(io);

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);
});

httpServer.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

