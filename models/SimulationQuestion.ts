import mongoose from "mongoose";

const simulationQuestionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    default: "כללי"
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const SimulationQuestion = mongoose.model("SimulationQuestion", simulationQuestionSchema);
export default SimulationQuestion;
