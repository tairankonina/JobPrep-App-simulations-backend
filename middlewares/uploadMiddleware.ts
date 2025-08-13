// import multer from 'multer';
// import { NextFunction, Request, Response } from "express";


// const storage = multer.memoryStorage();

// //העלאת קבצי PDF
// export const upload = multer({
//     storage,
//     fileFilter: (req, file, cb) => {
//         if (!file) {
//             return cb(null, true);
//         }
//         if (file.mimetype !== 'application/pdf') {
//             return cb(new Error('The file must be a PDF'));
//         }
//         cb(null, true);
//     }
// }).array('documents', 10);

// //העלאת קבציי תמונה
// export const uploadComplaintImages = multer({
//     storage: storage,
//     fileFilter: (req, file, cb) => {
//         if (!file) {
//             return cb(null, true);
//         }

//         const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/gif'];
//         if (!allowedMimeTypes.includes(file.mimetype)) {
//             return cb(new Error('Only image files (JPEG, PNG, GIF) are allowed for complaints.'));
//         }

//         cb(null, true);
//     },
//     limits: {
//         fileSize: 5 * 1024 * 1024,
//         files: 5 
// }}).array('images', 5); 


// export function handleFileError(err: any, req: Request, res: Response, next: NextFunction): void {
//     if (err && err.message === 'The file must be a PDF') {
//         res.status(400).json({ message: 'The file must be a PDF' });
//         return;
//     }
//     res.status(500).json({ message: 'Internal Server Error' });
//     return;
// }
import multer from 'multer';
import { NextFunction, Request, Response } from "express";


import path from 'path';
import fs from 'fs';

const uploadDir = 'uploads/';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}


const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir); // שמור קבצים בתיקיית 'uploads/'
    },
    filename: (req, file, cb) => {
        // צור שם קובץ ייחודי כדי למנוע דריסות
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});
//העלאת קבצי PDF
export const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (!file) {
            return cb(null, true);
        }
        if (file.mimetype !== 'application/pdf') {
            return cb(new Error('The file must be a PDF'));
        }
        cb(null, true);
    }
}).array('documents', 10);

//העלאת קבציי תמונה
export const uploadComplaintImages = multer({
    storage: storage, // <-- שינוי כאן
    fileFilter: (req, file, cb) => {
        if (!file) {
            return cb(null, true);
        }
        const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/gif'];
        if (!allowedMimeTypes.includes(file.mimetype)) {
            return cb(new Error('Only image files (JPEG, PNG, GIF) are allowed for complaints.'));
        }
        cb(null, true);
    },
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
        files: 5
    }
}).array('images', 5);

export function handleFileError(err: any, req: Request, res: Response, next: NextFunction): void {
    if (err && err.message === 'The file must be a PDF') {
        res.status(400).json({ message: 'The file must be a PDF' });
        return;
    }
    res.status(500).json({ message: 'Internal Server Error' });
    return;
}