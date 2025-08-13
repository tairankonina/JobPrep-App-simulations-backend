import cron from 'node-cron';
import { orderedSimulationModel } from "../models/orderedSimulation";
import { simulationMailReminderModel } from "../models/SimulationMailReminder";
import { remindBeforeSimultion } from "../services/emailService";

export async function checkAndSendReminders() {
    const day = new Date().getDate();
    if (day % 2 !== 0) return;

    try {
        const reminders = await simulationMailReminderModel.find({
            sent: false,
            sendAt: { $lte: new Date() },
        });

        for (const reminder of reminders) {
            const simulation = await orderedSimulationModel.findById(reminder.simulationId);

            await remindBeforeSimultion(reminder.userEmail, "User", simulation);
            await remindBeforeSimultion(reminder.expertEmail, "Expert", simulation);

            reminder.sent = true;
            await reminder.save();
            console.log(`Reminder sent and marked as sent`);
        }

    } catch (error) {
        console.error('Failed to send reminders:', error);
    }
}

cron.schedule('0 0 * * *', () => {
    console.log('Checking reminders (only on even days)...');
    checkAndSendReminders();
});
