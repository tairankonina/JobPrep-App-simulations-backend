import { NextFunction, Request, Response } from "express";
import { isExpertIn } from "./isExpertIn";
import { IsManagerIn } from "./IsManagerIn";

export function isManagerOrExpert(req: Request, res: Response, next: NextFunction) {
    isExpertIn(req, res, (err) => {
        if (!err)
            return next();

        IsManagerIn(req, res, (err2) => {
            if (!err2)
                res.status(403).json({ message: 'You are not authorized' });
            return next();
        });
    });
}
