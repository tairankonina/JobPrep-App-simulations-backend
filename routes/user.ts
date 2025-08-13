
import { Router } from "express";
import { addFevoriteExperts, expertRecommendation, getAllProfessions, getFevoriteExpertsForUser, getUserProfile, removeExportForFevorite, updateUserProfile } from "../controllers/user";
import { isUserIdMatching, isUserIn } from "../middlewares/isUserIn";

const userRouter = Router();


userRouter.patch('/:userId/updateFavorite', isUserIn, addFevoriteExperts);
userRouter.get('/:userId/yourFavorite', isUserIn, getFevoriteExpertsForUser);
userRouter.patch('/:userId/removeFavorite', isUserIn, removeExportForFevorite);
userRouter.get("/:id", isUserIn, getUserProfile);
userRouter.put("/:id",isUserIdMatching, updateUserProfile);
userRouter.get('/professions', getAllProfessions);
userRouter.post('/recommendation', expertRecommendation);



export default userRouter;

