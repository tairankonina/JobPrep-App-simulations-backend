import express from "express";
import {
  createSimulationQuestion,
  getAllSimulationQuestions,
  deleteSimulationQuestion
} from "../controllers/simulationQuestion";

const router = express.Router();

router.post("/", createSimulationQuestion);
router.get("/", getAllSimulationQuestions);
router.delete("/:id", deleteSimulationQuestion);

export default router;
