import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";


//בודקת אם יש תוקן בתוקף עבור המשתמש
export function isUserIn(req: Request, res: Response, next: NextFunction): void {
    const authorization = req.headers.authorization;
    if (!authorization) {
        res.status(401).json({ title: "User not logged in", message: "Please log in or register first." });
        return;
    }
    try {
        const token = authorization.split(" ")[1];
        const result = jwt.verify(token, process.env.SECRET_KEY!);
        (req as any).u = result;

        return next();
    } catch (err: any) {
        res.status(401).json({ title: "User not logged in", message: "Please log in or register: " + err.message });

    }
}




//parms-שב idשבתוקן זהה ל idבודקת אם ה  
export function isUserIdMatching(req: Request, res: Response, next: NextFunction): void {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
        res.status(401).json({ message: 'No token provided' });
        return;
    }
    try {
        const decoded = jwt.verify(token, process.env.SECRET_KEY!) as jwt.JwtPayload;
        if (decoded.expertId && decoded.expertId === req.params.id) {
            return next();
        }

        if (decoded.userId && decoded.userId === req.params.id) {
            return next();
        }
        res.status(403).json({ message: 'Unauthorized: ID mismatch' });
    } catch (err: any) {
        res.status(401).json({ title: "User not logged in", message: "Please log in or register: " + err.message });
    }
}
