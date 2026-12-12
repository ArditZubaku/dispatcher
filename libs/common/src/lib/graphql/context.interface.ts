import { Request, Response } from 'express';
import {} from 'passport';

export interface GQLContext {
  req: Request;
  res: Response;
}
