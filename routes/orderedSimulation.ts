import {  Request, Response, NextFunction } from "express";
import { Router } from "express";
import { isUserIn } from "../middlewares/isUserIn";
import {createSimulationOrder,cancelSimulationOrder,rescheduleSimulationOrder,reportSimulationIssue,rateExpertAfterSimulation,simulationHistory,duplicateSimulation, addFeedbackComment,completeSimulation, ReimindBeforeSimultion,} from "../controllers/orderedSimulation";

const orderedSimulationRouter = Router();

type RouteHandler = (req: Request, res: Response, next: NextFunction) => void;

orderedSimulationRouter.post("/feedback/:id", addFeedbackComment as RouteHandler);
orderedSimulationRouter.patch("/rateExpertAfterSimulation/:id", isUserIn, rateExpertAfterSimulation);
orderedSimulationRouter.post("/remindBeforeSimultion/:simId", isUserIn, ReimindBeforeSimultion);
orderedSimulationRouter.get("/getSimulationHistory/:id", isUserIn, simulationHistory);
orderedSimulationRouter.post("/report-issue/:simulationId",isUserIn, reportSimulationIssue);
orderedSimulationRouter.post("/",isUserIn, createSimulationOrder as RouteHandler);
orderedSimulationRouter.patch("/:simulationId/cancel",isUserIn, cancelSimulationOrder as RouteHandler);//3
orderedSimulationRouter.patch("/:simulationId/reschedule",isUserIn, rescheduleSimulationOrder as RouteHandler);//4
orderedSimulationRouter.post("/:simulationId/duplicate", isUserIn, duplicateSimulation as RouteHandler);//5
orderedSimulationRouter.post("/complete/:id",completeSimulation );





export default orderedSimulationRouter;
