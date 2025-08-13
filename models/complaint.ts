import { model } from "mongoose";

const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  content: { type: String, required: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  timestamp: { type: Date, default: Date.now },
});

const complaintSchema = new mongoose.Schema({
  reporterName: { type: String, required: true },
  reporterEmail: { type: String, required: true },
  description: { type: String, required: true },
  issueType: { type: String, required: true },
  againstUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  simulationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Simulation', required: true },
  expertId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expert', required: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['open', 'in progress', 'closed'], default: 'open' },
  messages: [messageSchema],
  images: [String],
  createdAt: { type: Date, default: Date.now },
});

export const ComplaintModel = model("Complaint", complaintSchema);
