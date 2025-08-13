import jwt from "jsonwebtoken";
import { Response } from 'express';


//טוקן לזיהי מומחה
export function generateTokenForExpert(Expert: any): string {
  const result = jwt.sign({ expertId: Expert._id, firstName: Expert.firstName, lastName: Expert.lastName }, process.env.SECRET_KEY as string, { expiresIn: "30d" });
  return result;

}



//טוקן לזיהוי משתמש
export function generateTokenForUser(user: any): string {
  const result = jwt.sign({ userId: user._id, email: user.email, userName: user.userName, phoneNum: user.phoneNum, role: user.role, }, process.env.SECRET_KEY as string, { expiresIn: '30d' });
  return result;
}



//טוקן לאיפוס סיסמא
export function generatePasswordToken(user: any): string {
  const result = jwt.sign({ userId: user._id }, process.env.SECRET_KEY as string, { expiresIn: '15m' });
  return result;
}



export const handleError = (res: Response, status: number, title: string, message: string): void => {
  res.status(status).json({ title, message });
};



