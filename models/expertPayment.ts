import mongoose, { Schema, model } from 'mongoose';

const expertPaymentSchema = new Schema({
    expertId: { type: Schema.Types.ObjectId, ref: 'Expert', required: true },
    paidAt: { type: Date, required: true },
    simulation: { type: Schema.Types.ObjectId, ref: 'Simulation' },
    orderdSimulationId: { type: Schema.Types.ObjectId, ref: 'orderedSimulation' },
    grossAmount: { type: Number, required: true }, 
    commissionAmount: { type: Number, required: true },
    commissionPercentage: { type: Number, default: 15 },
    vatAmount: { type: Number, required: true },
    vatPercentage: { type: Number, default: 12 },
    amount: { type: Number, required: true }, 
    note: { type: String },
  });
  

export const expertPaymentModel = model('ExpertPayment', expertPaymentSchema);