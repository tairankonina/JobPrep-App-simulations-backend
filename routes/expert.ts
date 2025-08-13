import e, { RequestHandler, Router } from 'express';
import { handleFileError, upload } from '../middlewares/uploadMiddleware';
import { approveSimulation, expertVerification, getAllExperts, getAvailableHours, getExpertAutoMessages, getExpertById, getExpertDashboard, getExpertPricing, getScheduledSimulationsForExpert, setRecurringAvailability, signupExpert, updateAvailability, updateDocumentsUsageApproval, updateExpertAutoMessage, updateExpertPaymentDetails, updateExpertPricing, updateWeeklyAvailability } from '../controllers/expert';
import { isUserIdMatching, isUserIn } from '../middlewares/isUserIn';
import { isExpertIn } from '../middlewares/isExpertIn';
import { IsManagerIn } from '../middlewares/IsManagerIn';
import { getMonthlyTaxReport } from '../controllers/taxReport';


const expertRouter = Router();



expertRouter.post('/signup', upload, handleFileError, signupExpert as RequestHandler);
expertRouter.patch('/updateAvailability/:id',  isUserIdMatching, isExpertIn,updateAvailability);
expertRouter.patch('/expertVerification/:id', IsManagerIn, expertVerification);
expertRouter.get('/availability/:id', isUserIn, getAvailableHours);
expertRouter.patch('/:id/auto-message', isExpertIn, updateExpertAutoMessage);
expertRouter.patch('/:id/update-documents-usage-approval', isExpertIn, updateDocumentsUsageApproval);
expertRouter.get('/:id/pricing', isUserIn, getExpertPricing);
expertRouter.put('/update-payment-details/:id', isUserIdMatching, isExpertIn, updateExpertPaymentDetails);
expertRouter.post('/recurring', setRecurringAvailability);
expertRouter.get('/:id/dashboard', isUserIdMatching, isExpertIn, getExpertDashboard);
expertRouter.post('/taxReport/:id',getMonthlyTaxReport);
expertRouter.get('/',getAllExperts);
expertRouter.get('/:id',getExpertById);
expertRouter.get('/autoMessage/:id',getExpertAutoMessages );
expertRouter.get('/getScheduledSimulations/:id', isUserIdMatching, isExpertIn, getScheduledSimulationsForExpert);
expertRouter.patch('/approveSimulation/:id', isExpertIn, approveSimulation);
expertRouter.patch('/:id/updateWeeklyAvailability', isExpertIn, updateWeeklyAvailability);




export default expertRouter;

