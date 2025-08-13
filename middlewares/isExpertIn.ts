import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";



//בודקת אם המשתמש הוא מומחה
export async function isExpertIn(req: Request, res: Response, next: NextFunction) {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
        res.status(401).json({ message: 'No token provided' });
        return;
    }
    try {
        const decoded = jwt.verify(token, process.env.SECRET_KEY!) as jwt.JwtPayload;

        if (('role' in decoded)) {
            res.status(403).json({ message: 'Not an expert' });
            return;
        }
        next();
    } catch (err) {
        res.status(401).json({ message: 'Invalid token' });
    }
}

