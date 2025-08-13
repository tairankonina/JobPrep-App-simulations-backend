import { Router } from "express";
import { getYourNotifications, markNotificationAsRead, sendNotification } from "../controllers/notification";
import { isUserIdMatching, isUserIn } from "../middlewares/isUserIn";


const notificationRouter = Router();

notificationRouter.get('/yourNotifications/:id',getYourNotifications );
notificationRouter.post('/sendNotification',isUserIdMatching,sendNotification );
notificationRouter.patch('/markAsRead/:id',isUserIn,markNotificationAsRead );



export default notificationRouter;
