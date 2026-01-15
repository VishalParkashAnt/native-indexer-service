import * as http from 'http';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import registerRoutes from '../api/routes/index';
import { config } from './config';
import { logger } from './logger';

export class App {
  public express: express.Application;

  public httpServer: http.Server;

  constructor() {
    this.express = express();
    this.httpServer = http.createServer(this.express);
  }

  public async init(): Promise<void> {
    this.setupMiddlewares();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  private setupMiddlewares(): void {
    this.express.use(helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }));
    this.express.use(express.json({ limit: '100mb' }));
    this.express.use(express.urlencoded({ limit: '100mb', extended: true }));
    
    // TODO: Configure CORS properly based on environment
    this.express.use(cors());
    
    this.express.use((req, res, next) => {
      logger.debug(`${req.method} ${req.url}`);
      next();
    });
  }

  private setupRoutes(): void {
    this.express.get('/', (req, res) => {
      res.json({ message: `${config.projectName} Indexer Service API` });
    });

    this.express.use(`/${config.projectName}`, registerRoutes());
  }

  private setupErrorHandling(): void {
    this.express.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
      logger.error('Unhandled error', { error: err.message, stack: err.stack });
      res.status(err.status || 500).json({
        error: true,
        message: err.message || 'Internal Server Error',
      });
    });
  }

  public listen(): void {
    this.httpServer.listen(config.port, () => {
      logger.info(`Server listening on port ${config.port}`);
    });
  }
}
