import type { Request, Response, NextFunction } from "express"

class ExpressMiddleware {
    public create() {
        return (req: Request, res: Response, next: NextFunction) => {
            console.log("Incoming Request");

            console.log(req.method)
            console.log(req.originalUrl)

            next()

        }
    }
}

export default ExpressMiddleware