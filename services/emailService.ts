import nodemailer from 'nodemailer';
import { getCategoryNameById } from '../utils/categoryMappings';
import { config } from 'dotenv';
import e from 'express';


//מייל לשליחת תזכורת לפני סימולציה
export async function remindBeforeSimultion(email: string, type: 'User' | 'Expert', simulation: any): Promise<void> {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const categoryName = await getCategoryNameById(simulation.categoryId);
    const role = type;

    const roleMessage = role === 'Expert'
      ? 'please be prepared to provide your expertise during the session.'
      : 'please make sure you are ready for the simulation.';

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: `Reminder for Your Upcoming Simulation in ${categoryName}`,
      html: `
              <div style="font-family: Arial, sans-serif; text-align: center; line-height: 1.6; padding: 20px; background-color: #f7f7f7;">
                <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 20px; border-radius: 8px; box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);">
                  <h2 style="color:rgb(6, 13, 77);">Reminder for Your Upcoming Simulation</h2>
                  <p>Hello ${role},</p>
                  <p>This is a friendly reminder that your scheduled simulation will take place on:</p>
                  <p><strong>Date:</strong> ${simulation.date}</p>
                  <p><strong>Time:</strong> ${simulation.startTime}</p>
                  <p>As a <strong>${role}</strong>, ${roleMessage}</p>
                  <p>If you have any questions or need to reschedule, feel free to contact us.</p>
                  <hr>
                  <p style="font-size: 12px; color: #888;">Best regards, <br>Your Simulation Team</p>
                </div>
              </div>
            `,
    };

    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error('Error sending email:', error);
  }
}



//מייל לשליחת טוקן לאיפוס סיסמא
export async function sendPasswordResetToken(user: any, email: string, token: string): Promise<void> {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const client_url=process.env.CLIENT_URL;
    const resetLink = `${client_url}/screens/ResetPasswordScreen?token=${token}`;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Reset your password',
      html: `
          <div style="font-family: Arial, sans-serif; text-align: center; line-height: 1.6; padding: 20px; background-color: #f7f7f7;">
            <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 20px; border-radius: 8px; box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);">
              <h2 style="color:#f44336;">Password Reset</h2>
              <p>Hello ${user.userName || user.firstName+' '+user.lastName},</p>
              <p>You requested to reset your password. Click the button below to proceed:</p>
              <a href="${resetLink}" style="display: inline-block; padding: 10px 20px; background-color:#f44336; color: white; text-decoration: none; border-radius: 5px; font-size: 16px;">Reset Password</a>
              <p>If the button doesn't work, copy and paste this link into your browser:</p>
              <p style="word-break: break-all;">${resetLink}</p>
              <hr>
              <p style="font-size: 12px; color: #888;">If you did not request this, you can ignore this email.</p>
            </div>
          </div>
        `,
    };

    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error('Error sending HTML email:', error);
  }
}

//פונקציה לשליחת מייל למשתמש על שהסימולציה שהזמין אושרה ע"י המומחה
// export async function sendSimulationApprovedEmail(email: string, simulation: any): Promise<void> {
//   try {
//     const transporter = nodemailer.createTransport({
//       service: 'gmail',
//       auth: {
//         user: process.env.EMAIL_USER,
//         pass: process.env.EMAIL_PASS,
//       },
//     });

//     const categoryName = await getCategoryNameById(simulation.categoryId);

//     const mailOptions = {
//       from: process.env.EMAIL_USER,
//       to: email,
//       subject: `Your Simulation in ${categoryName} Has Been Approved`,
//       html: `
//               <div style="font-family: Arial, sans-serif; text-align: center; line-height: 1.6; padding: 20px; background-color: #f7f7f7;">
//                 <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 20px; border-radius: 8px; box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);">
//                   <h2 style="color:rgb(6, 13, 77);">Simulation Approved</h2>
//                   <p>Hello,</p>
//                   <p>We are pleased to inform you that your simulation in the category <strong>${categoryName}</strong> has been approved.</p>
//                   <p><strong>Date:</strong> ${simulation.date}</p>
//                   <p><strong>Time:</strong> ${simulation.startTime}</p>
//                   <p>If you have any questions or need further assistance, feel free to contact us.</p>
//                   <hr>
//                   <p style="font-size: 12px; color: #888;">Best regards, <br>Your Simulation Team</p>
//                 </div>
//               </div>
//             `,
//     };

//     await transporter.sendMail(mailOptions);
//   } catch (error) {
//     console.error('Error sending email:', error);
//   }
// }


