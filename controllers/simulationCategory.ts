import { Request, Response } from 'express';
import { validateObjectId } from '../utils/validators';
import { simulationCategory } from '../models/simulationCategory';

/**
 * מחזירה קטגוריה לפי מזהה ייחודי (ID)
 * @param req.params.id - מזהה הקטגוריה (string), חייב להיות ObjectId תקין
 * @param req - בקשת HTTP עם פרמטר מזהה הקטגוריה ב-URL
 * @param res - תגובה עם אובייקט קטגוריה או הודעת שגיאה
 * @returns Promise<void>
 */
export async function getCategoryById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    if (!validateObjectId(id)) {
        res.status(400).json({ message: 'Invalid user or expert ID format' });
        return;
    }

    try {
        const category = await simulationCategory.findById(id);
        if (!category) {
            res.status(404).json({ message: 'Category not found' });
            return;
        }
        res.json({ message: 'your category is', category });

    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

/**
 * מחזירה קטגוריה לפי שם
 * @param req.params.name - שם הקטגוריה (string)
 * @param req - בקשת HTTP עם פרמטר שם הקטגוריה ב-URL
 * @param res - תגובה עם אובייקט קטגוריה או הודעת שגיאה
 * @returns Promise<void>
 */
export async function getCategoryByName(req: Request, res: Response): Promise<void> {
    const { name } = req.params;
    try {
        const category = await simulationCategory.findOne({ name });
        if (!category) {
            res.status(404).json({ message: 'Category not found' });
            return;
        }
        res.json({ message: 'your category is', category });

    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

/**
 * מחזירה את כל הקטגוריות הקיימות
 * @param req - בקשת HTTP ללא פרמטרים
 * @param res - תגובה עם מערך כל הקטגוריות או הודעת שגיאה
 * @returns Promise<void>
 */
export async function getAllCategories(req: Request, res: Response): Promise<void> {
    try {
        const categories = await simulationCategory.find();
        if (categories.length === 0) {
            res.status(404).json({ message: 'No categories found' });
            return;
        }
        res.json({ message: 'All categories', categories });

    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
}