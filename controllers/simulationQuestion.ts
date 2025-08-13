import { Request, Response } from "express";
import SimulationQuestionModel from "../models/SimulationQuestion";
// POST /api/questions
export const createSimulationQuestion = async (req: Request, res: Response) => {
  const { question, category } = req.body;
  try {
    const newQuestion = await SimulationQuestionModel.create({ question, category });
    res.status(201).json(newQuestion);
  } catch (err) {
    res.status(400).json({ error: "שגיאה בהוספת שאלה" });
  }
};

// GET /api/questions
export const getAllSimulationQuestions = async (req: Request, res: Response) => {
  try {
    const questions = await SimulationQuestionModel.find();
    res.json(questions);
  } catch (err) {
    res.status(500).json({ error: "שגיאה בשליפה" });
  }
};

// DELETE /api/questions/:id
export const deleteSimulationQuestion = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    await SimulationQuestionModel.findByIdAndDelete(id);
    res.sendStatus(204);
  } catch (err) {
    res.status(404).json({ error: "שאלה לא נמצאה" });
  }
};
