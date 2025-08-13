
import mongoose from "mongoose";
import { simulationCategory } from "../models/simulationCategory";

//מקבלת תאריך ומחזירה את התאריך העתידי הקרוב ביותר
//אם אין תאריך null או
export function getNearestAvailabilityDate(availability: any[]): Date | null {
    const now = new Date();
    const upcoming = availability?.map((a: any) => new Date(a.date)).filter((d: Date) => d >= now) || [];
    return upcoming.length ? new Date(Math.min(...upcoming.map(d => d.getTime()))) : null;
  }


//body-פונקציה להוצאת סדר המיון לפי מה שמגיע ב  
export function getSortOrderFromBody(body: any) {
    const sortOrder: string[] = [];
    
    if (body.rating) sortOrder.push('rating');
    if (body.available) sortOrder.push('available');
    
    return sortOrder;
  }

// פונקציה לסינון מומחים לפי קטגוריה
export async function filterExpertsByCategory(expertsRaw: any[], categoryId: string) {
    const categoryObjectId = new mongoose.Types.ObjectId(categoryId);
    const categoryExists = await simulationCategory.findById(categoryObjectId);
  
    if (!categoryExists) {
      throw new Error('No category with this ID');
    }
  
    return expertsRaw.filter(expert =>
      expert.professionalFields?.some((field: mongoose.Types.ObjectId) => field.equals(categoryObjectId))
    );
  }
  