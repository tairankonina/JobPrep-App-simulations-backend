import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export function IsManagerIn(req: Request, res: Response, next: NextFunction): void {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
        res.status(401).json({ message: 'No token provided' });
        return
    }

    try {
        const decoded = jwt.verify(token, process.env.SECRET_KEY!) as jwt.JwtPayload;
        if (decoded.role !== "MANAGER") {
            res.status(403).json({ message: 'Only managers are allowed' });
            return;
        }
        return next();
    } catch (err) {
         res.status(401).json({ message: 'Invalid token' });
         return;
    }
}

