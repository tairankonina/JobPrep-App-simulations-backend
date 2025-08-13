
import { Response } from "express";

export const handleError = (res: Response, status: number, title: string, message: string): Response => {
    return res.status(status).json({ title, message });
};
