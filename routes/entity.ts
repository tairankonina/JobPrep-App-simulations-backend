
import { Router } from 'express';
import { deleteUserOrExpert, postPasswordByToken, requestPasswordReset } from '../controllers/entity';
import { validateChatAccess } from '../controllers/chat';
import { isUserIdMatching, isUserIn } from '../middlewares/isUserIn';

const entityRouter = Router();

entityRouter.delete('/delete/:id', isUserIdMatching, deleteUserOrExpert);
entityRouter.post("/password-reset", requestPasswordReset);
entityRouter.patch("/password-reset", postPasswordByToken);
entityRouter.post('/chat/:simulationId',isUserIn, validateChatAccess);



export default entityRouter;
