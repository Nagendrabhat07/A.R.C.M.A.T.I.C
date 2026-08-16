class ExpressMiddleware {
    create() {
        return (req, res, next) => {
            console.log("Incoming Request");
            console.log(req.method);
            console.log(req.originalUrl);
            next();
        };
    }
}
export default ExpressMiddleware;
//# sourceMappingURL=ExpressMiddleware.js.map