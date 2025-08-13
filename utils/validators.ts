import mongoose from "mongoose";

export const validateEmail = (email: string): boolean => {
    const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return regex.test(email);
};

export const validatePassword = (password: string): boolean => {
    const regex = /^(?=.*[a-zA-Z])(?=.*\d)[A-Za-z\d]{7,15}$/;
    return regex.test(password);
};

export const validatePhoneNumber = (phone_number: string): boolean => {
    const regex = /^[0-9]{10}$/; 
    return regex.test(phone_number);
};


export function validateObjectId(id: string): boolean {
    return mongoose.Types.ObjectId.isValid(id);
  }

