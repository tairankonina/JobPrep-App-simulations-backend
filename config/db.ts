
import mongoose, { connect } from "mongoose";

export function connectToDb() {
    mongoose.set('strictQuery', true); 
    let DB_URL = process.env.DB_URL;
    connect(DB_URL as string)
        .then(() => console.log("MongoDB connected"))
        .catch(err => {
            console.error("Cannot connect to MongoDB", err);
            process.exit(1);
        });
}

// import mongoose from 'mongoose';

// export const connectToDb = async (): Promise<void> => {
//   try {
//     const dbUrl = process.env.DB_URL!;
//     await mongoose.connect(dbUrl);
//     console.log('✅ Connected to MongoDB');
//   } catch (error) {
//     console.error('❌ Error connecting to MongoDB:', error);
//     process.exit(1);
//   }
// };

