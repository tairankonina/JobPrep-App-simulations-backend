import { Router } from "express";
import { getAllSimulations, getExpertSimulations,getCandidateProgress } from "../controllers/simulation";

const simulationRouter = Router();

simulationRouter.get('/getAllSimulations', getAllSimulations);
simulationRouter.get('/getExpertSimulations/:id', getExpertSimulations);
simulationRouter.get('/candidate/:candidateId/progress', getCandidateProgress);

export default simulationRouter;

