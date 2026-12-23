import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { REQUEST_ID_HEADER } from '@pathly/shared';

export interface RequestWithId extends Request {
  requestId: string;
}

const VALID_REQUEST_ID_PATTERN = /^[a-zA-Z0-9._-]{1,128}$/;

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header(REQUEST_ID_HEADER);
  const requestId =
    incoming && VALID_REQUEST_ID_PATTERN.test(incoming) ? incoming : crypto.randomUUID();

  (req as RequestWithId).requestId = requestId;
  res.setHeader(REQUEST_ID_HEADER, requestId);
  next();
}
