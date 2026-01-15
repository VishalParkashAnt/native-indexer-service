import { Response } from 'express';
import { logger } from '../../core/logger';

export abstract class BaseController {
  protected ok<T>(res: Response, data?: T, message: string = 'Success') {
    return res.status(200).json({
      error: false,
      message,
      data: this.serialize(data),
    });
  }

  protected serialize(data: any): any {
    return JSON.parse(JSON.stringify(data, (key, value) =>
      typeof value === 'bigint' ? value.toString() : value
    ));
  }

  protected created<T>(res: Response, data?: T, message: string = 'Created') {
    return res.status(201).json({
      error: false,
      message,
      data,
    });
  }

  protected clientError(res: Response, message: string = 'Bad Request') {
    return res.status(400).json({
      error: true,
      message,
    });
  }

  protected unauthorized(res: Response, message: string = 'Unauthorized') {
    return res.status(401).json({
      error: true,
      message,
    });
  }

  protected forbidden(res: Response, message: string = 'Forbidden') {
    return res.status(403).json({
      error: true,
      message,
    });
  }

  protected notFound(res: Response, message: string = 'Not Found') {
    return res.status(404).json({
      error: true,
      message,
    });
  }

  protected fail(res: Response, error: any, message: string = 'Internal Server Error') {
    logger.error(message, { error: error.message, stack: error.stack });
    return res.status(500).json({
      error: true,
      message,
    });
  }
}
