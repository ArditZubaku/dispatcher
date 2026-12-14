import { Request, Response } from 'express';

export interface GQLContext {
  req: Request & { user?: unknown };
  res: Response;
}
