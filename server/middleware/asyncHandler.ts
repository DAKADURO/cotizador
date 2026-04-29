/**
 * asyncHandler — Express Async Error Wrapper
 *
 * Elimina el boilerplate try/catch de cada route handler.
 * Si el handler arroja un error (sync o async), lo pasa automáticamente
 * al error handler global de Express.
 *
 * Antes:
 *   app.get('/api/foo', async (req, res) => {
 *     try { ... } catch (error) { res.status(500).json(...) }
 *   });
 *
 * Después:
 *   app.get('/api/foo', asyncHandler(async (req, res) => {
 *     // si esto arroja, el error handler global lo captura
 *   }));
 */
import type { Request, Response, NextFunction, RequestHandler } from "express";

type AsyncRequestHandler = (req: Request, res: Response, next: NextFunction) => Promise<any>;

export function asyncHandler(fn: AsyncRequestHandler): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
