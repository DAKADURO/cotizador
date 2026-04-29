import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';

export function apiEtag(req: Request, res: Response, next: NextFunction) {
  const originalJson = res.json.bind(res);
  res.json = function (body: any) {
    if (req.method === 'GET' && res.statusCode === 200) {
      const etag = '"' + crypto.createHash('md5').update(JSON.stringify(body)).digest('hex') + '"';
      res.setHeader('ETag', etag);
      res.setHeader('Vary', 'Accept-Encoding');
      if (req.headers['if-none-match'] === etag) {
        return res.status(304).end();
      }
    }
    return originalJson(body);
  };
  next();
}
