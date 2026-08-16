import type { Request, Response, NextFunction } from "express";
declare class ExpressMiddleware {
    create(): (req: Request, res: Response, next: NextFunction) => void;
}
export default ExpressMiddleware;
//# sourceMappingURL=ExpressMiddleware.d.ts.map