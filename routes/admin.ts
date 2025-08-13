import { Router } from "express";
import { IsManagerIn } from "../middlewares/IsManagerIn";
import { expertVerification, getAdminStats } from "../controllers/admin";




const adminRouter = Router();

adminRouter.patch('/expertVerification/:id', IsManagerIn, expertVerification);
adminRouter.get('/adminStats', getAdminStats);






export default adminRouter;

