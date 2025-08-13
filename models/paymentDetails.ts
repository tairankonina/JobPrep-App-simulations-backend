import { Schema, model } from 'mongoose';
import Joi from 'joi';

const PAYMENT_METHODS = ['bit', 'paypal', 'bank'] as const;

export const paymentDetailsSchema = new Schema({
  method: {
    type: String,
    required: true,
    enum: PAYMENT_METHODS,
  },
  phoneNumber: {
    type: String,
  },
  paypalEmail: {
    type: String,
  },
  accountNumber: {
    type: String,
  },
  bankName: {
    type: String,
  },
  branchNumber: {
    type: String,
  },
  iban: {
    type: String,
  },
}, { _id: false });


export const paymentDetailsJoiSchema = Joi.object({
  method: Joi.string().valid(...PAYMENT_METHODS).required(),
  phoneNumber: Joi.string().when('method', {
    is: 'bit',
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  paypalEmail: Joi.string().email().when('method', {
    is: 'paypal',
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  accountNumber: Joi.string().when('method', {
    is: 'bank',
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  bankName: Joi.string().when('method', {
    is: 'bank',
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  branchNumber: Joi.string().when('method', {
    is: 'bank',
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  iban: Joi.string().min(15).when('method', {
    is: 'bank',
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
});

export const validatePaymentDetails = (data: any) => {
  return paymentDetailsJoiSchema.validate(data, { abortEarly: false });
};
