import { Request, Response } from 'express';
import { User, userModel, validateFavoriteExperts } from '../models/user';
import { Types } from 'mongoose';
import { handleError } from '../utils/generateToken';
import { validateObjectId } from '../utils/validators';
import { filterExpertsByCategory, getNearestAvailabilityDate, getSortOrderFromBody } from '../utils/recommendation';
import { expertModel } from '../models/expert';

const findUserById = async (id: string): Promise<User | null> => {
  return await userModel.findById(id);
};

/**
 * מחזיר פרופיל משתמש לפי מזהה
 * @param req.params.id - מזהה המשתמש
 * @param res - פרטי המשתמש ללא הסיסמה
 */
export const getUserProfile = async (req: Request, res: Response) => {
  try {
    const user = await findUserById(req.params.id);
    if (!user) {
      return handleError(res, 404, 'Not Found', 'User not found');
    }

    const { password_hash, ...userWithoutPassword } = (user as any).toObject();
    res.json(userWithoutPassword);
  } catch {
    return handleError(res, 500, 'Server Error', 'An internal server error occurred');
  }
};

/**
 * עדכון פרופיל משתמש
 * @param req.params.id - מזהה המשתמש לעדכון
 * @param req.body - שדות לעדכון בפרופיל
 * @param res - פרופיל מעודכן ללא הסיסמה
 */
export const updateUserProfile = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    let user = await userModel.findById(id);
    let isExpert = false;
    if (!user) {

      user = await expertModel.findById(id);
      isExpert = !!user;
    }
    if (!user) {
      return handleError(res, 404, 'Not Found', 'User or expert not found');
    }

    const { userName,firstName,lastName,email, phone,location,linkedinUrl,description,professionalFields,profilPicture,yearsOfExperience } = req.body;

    if (email && email !== user.email) {
      if (!isExpert) {
        const existingUser = await userModel.findOne({ email });
        if (existingUser) {
          return handleError(res, 400, 'Validation Error', 'The email address is already in use');
        }
      } else {
        const existingExpert = await expertModel.findOne({ email });
        if (existingExpert) {
          return handleError(res, 400, 'Validation Error', 'The email address is already in use');
        }
      }
    }

    let updateFields: any;
    if (!isExpert) {
      updateFields = {
        userName,
        email,
        phone,
      };
    } else {
      updateFields = {
        firstName,
        lastName,
        email,
        phone,
        location,
        linkedinUrl,
        description,
        professionalFields,
        profilPicture,
        yearsOfExperience: Number(yearsOfExperience) 
      };
    }

    Object.keys(updateFields).forEach(key => updateFields[key] === undefined && delete updateFields[key]);

    let updatedUser;
    if (!isExpert) {
      updatedUser = await userModel.findByIdAndUpdate(id, updateFields, { new: true }).select('-password_hash');
    } else {
      updatedUser = await expertModel.findByIdAndUpdate(id, updateFields, { new: true }).select('-password_hash')// להוסיף את פרטי התחומים
        ;
    }
    console.log('Update fields:', updatedUser);

    res.json(updatedUser);
  } catch (err) {
    return handleError(res, 500, 'Server Error', 'Error occurred while updating profile');
  }
};

/**
 * מחזיר את כל תחומי המקצוע הקיימים
 * @param req - אין פרמטרים
 * @param res - מערך תחומי מקצוע
 */
export async function getAllProfessions(req: Request, res: Response): Promise<void> {
  try {
    const professions = await userModel.distinct("profession", { profession: { $ne: null } });
    if (!professions || professions.length === 0) {
      res.status(404).json({ message: "No professions found." });
      return;
    }
    res.status(200).json({ professions });
  } catch (error: any) {
    handleError(res, 500, "Server Error", "Error occurred while retrieving professions.");
  }
}

/**
 * הוספת מומחים מועדפים למשתמש
 * @param req.params.userId - מזהה המשתמש
 * @param req.body.favoriteExperts - מערך מזהי מומחים להוספה
 * @param res - משתמש מעודכן עם מומחים מועדפים
 */
export async function addFevoriteExperts(req: Request, res: Response): Promise<void> {
  const { userId } = req.params;
  const { favoriteExperts } = req.body;

  if (!validateObjectId(userId)) {
    res.status(400).json({ message: 'Invalid user ID.' });
    return;
  }

  try {
    await validateFavoriteExperts(favoriteExperts);
  } catch (error: any) {
    res.status(400).json({ message: error.details?.map((d: any) => d.message).join(', ') || error.message || 'Validation failed.' });
    return;
  }

  try {
    const user = await userModel.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }

    const expertIds: Types.ObjectId[] = favoriteExperts.map((id: string) => new Types.ObjectId(id));
    const uniqueIds = [...new Set([...user.favoriteExperts, ...expertIds])];
    user.favoriteExperts = uniqueIds;
    await user.save();

    res.status(200).json({ message: 'Favorite experts added successfully.', user });
  } catch {
    res.status(500).json({ message: 'Server error.' });
  }
}

/**
 * קבלת רשימת המומחים המועדפים של המשתמש
 * @param req.params.userId - מזהה המשתמש
 * @param res - מערך מזהי מומחים מועדפים
 */
export async function getFevoriteExpertsForUser(req: Request, res: Response): Promise<void> {
  const { userId } = req.params;

  if (!validateObjectId(userId)) {
    res.status(400).json({ message: 'Invalid user ID.' });
    return;
  }
   
  try {
    const user = await userModel.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    res.status(200).json({ message: 'Favorite experts retrieved successfully.', favoriteExperts: user.favoriteExperts });
  } catch {
    res.status(500).json({ message: 'Server error.' });
  }
}

/**
 * הסרת מומחים מהמועדפים של המשתמש
 * @param req.params.userId - מזהה המשתמש
 * @param req.body.favoriteExperts - מערך מזהי מומחים להסרה
 * @param res - משתמש מעודכן ללא המומחים שהוסרו
 */
export async function removeExportForFevorite(req: Request, res: Response): Promise<void> {
  const { userId } = req.params;
  const { favoriteExperts } = req.body;

  if (!validateObjectId(userId)) {
    res.status(400).json({ message: 'Invalid user ID.' });
    return;
  }

  try {
    await validateFavoriteExperts(favoriteExperts);
  } catch (error: any) {
    res.status(400).json({ message: error.details?.map((d: any) => d.message).join(', ') || error.message || 'Validation failed.' });
    return;
  }

  try {
    const user = await userModel.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    user.favoriteExperts = user.favoriteExperts.filter((id: Types.ObjectId) => !favoriteExperts.includes(id.toString()));
    await user.save();
    res.status(200).json({ message: 'Favorite experts removed successfully.', user });
  } catch {
    res.status(500).json({ message: 'Server error.' });
  }
}

/**
 * קבלת מומחים מומלצים על פי קריטריונים
 * @param req.body.rating - מיון לפי דירוג (boolean)
 * @param req.body.available - מיון לפי זמינות (boolean)
 * @param req.body.categoryId - סינון לפי קטגוריית מומחים (string)
 * @param res - מערך מומחים ממוין ומסונן
 */
export async function expertRecommendation(req: Request, res: Response): Promise<void> {
  const { rating = false, available = false, categoryId } = req.body;

  try {
    let expertsRaw = await expertModel.find({ isVisibleToCandidates: true }).lean();

    if (!expertsRaw.length) {
      res.status(404).json({ message: 'No experts found' });
      return;
    }

    if (categoryId) {
      expertsRaw = await filterExpertsByCategory(expertsRaw, categoryId);
    }

    const experts = expertsRaw
      .map(expert => {
        const nearestDate = getNearestAvailabilityDate(expert.availability);
        return nearestDate ? { ...expert, nearestAvailabilityDate: nearestDate } : null;
      })
      .filter(Boolean) as (typeof expertsRaw[0] & { nearestAvailabilityDate: Date })[];

    if (experts.length === 0) {
      res.status(404).json({ message: 'No experts with future availability' });
      return;
    }

    const sortOrder = getSortOrderFromBody(req.body);
    let sortedExperts = [...experts];

    for (const key of sortOrder) {
      if (key === 'available' && available) {
        sortedExperts.sort((a, b) => a.nearestAvailabilityDate.getTime() - b.nearestAvailabilityDate.getTime());
      }

      if (key === 'rating' && rating) {
        sortedExperts.sort((a, b) => b.avgRate - a.avgRate);
      }
    }

    if (!sortedExperts.length) {
      const reason = rating && !available ? 'desired rating' : available && !rating ? 'desired availability' : 'given criteria';
      res.status(404).json({ message: `No experts with the ${reason}` });
      return;
    }

    res.status(200).json({ experts: sortedExperts });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
}