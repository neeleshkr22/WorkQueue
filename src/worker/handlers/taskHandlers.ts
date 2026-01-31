import { Task } from '../../common/types';
import { TaskHandler } from './taskHandler';

// handles sending emails
export class SendEmailHandler implements TaskHandler {
  type = 'send_email';

  async execute(task: Task): Promise<void> {
    const { to, subject, body, cc, bcc } = task.payload;

    console.log('[EMAIL] Sending email...');
    console.log(`  To: ${to}`);
    console.log(`  Subject: ${subject}`);
    if (cc) console.log(`  CC: ${cc}`);
    if (bcc) console.log(`  BCC: ${bcc}`);
    if (body) console.log(`  Body: ${body.substring(0, 50)}...`);

    // simulate sending - replace with actual email service like SendGrid
    await this.simulateEmailSend();

    console.log(`[EMAIL] Email sent to ${to}`);
  }

  private async simulateEmailSend(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, 100));
  }
}

// handles image resizing
export class ResizeImageHandler implements TaskHandler {
  type = 'resize_image';

  async execute(task: Task): Promise<void> {
    const { imageUrl, new_x, new_y, format, quality } = task.payload;

    console.log('[IMAGE] Resizing image...');
    console.log(`  Image: ${imageUrl || 'uploaded file'}`);
    console.log(`  New size: ${new_x}x${new_y}`);
    if (format) console.log(`  Format: ${format}`);
    if (quality) console.log(`  Quality: ${quality}%`);

    // simulate processing - replace with sharp or jimp in production
    await this.simulateImageResize();

    console.log(`[IMAGE] Image resized to ${new_x}x${new_y}`);
  }

  private async simulateImageResize(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, 200));
  }
}

// handles pdf generation
export class GeneratePdfHandler implements TaskHandler {
  type = 'generate_pdf';

  async execute(task: Task): Promise<void> {
    const { templateId, data, filename, options } = task.payload;

    console.log('[PDF] Generating PDF...');
    console.log(`  Template: ${templateId || 'default'}`);
    console.log(`  Filename: ${filename || 'output.pdf'}`);
    if (options) console.log(`  Options: ${JSON.stringify(options)}`);

    // simulate generation - replace with puppeteer or pdfkit in production
    await this.simulatePdfGeneration();

    console.log(`[PDF] Generated: ${filename || 'output.pdf'}`);
  }

  private async simulatePdfGeneration(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, 300));
  }
}

// handles sending sms
export class SendSmsHandler implements TaskHandler {
  type = 'send_sms';

  async execute(task: Task): Promise<void> {
    const { phoneNumber, message } = task.payload;

    console.log('[SMS] Sending SMS...');
    console.log(`  To: ${phoneNumber}`);
    console.log(`  Message: ${message?.substring(0, 50)}...`);

    // simulate sending - replace with Twilio or AWS SNS in production
    await this.simulateSmsSend();

    console.log(`[SMS] SMS sent to ${phoneNumber}`);
  }

  private async simulateSmsSend(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, 100));
  }
}

// handles push notifications
export class PushNotificationHandler implements TaskHandler {
  type = 'push_notification';

  async execute(task: Task): Promise<void> {
    const { userId, title, body, data } = task.payload;

    console.log('[PUSH] Sending notification...');
    console.log(`  User: ${userId}`);
    console.log(`  Title: ${title}`);
    console.log(`  Body: ${body?.substring(0, 50)}...`);

    // simulate sending - replace with FCM or APNS in production
    await this.simulatePushNotification();

    console.log(`[PUSH] Notification sent to ${userId}`);
  }

  private async simulatePushNotification(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, 50));
  }
}

// handles data exports
export class DataExportHandler implements TaskHandler {
  type = 'data_export';

  async execute(task: Task): Promise<void> {
    const { format, filters, destination } = task.payload;

    console.log('[EXPORT] Exporting data...');
    console.log(`  Format: ${format || 'csv'}`);
    console.log(`  Destination: ${destination || 'email'}`);
    if (filters) console.log(`  Filters: ${JSON.stringify(filters)}`);

    // simulate export - replace with actual db query and file generation
    await this.simulateDataExport();

    console.log(`[EXPORT] Data exported in ${format || 'csv'} format`);
  }

  private async simulateDataExport(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, 500));
  }
}

// list of all default handlers
export const defaultHandlers = [
  new SendEmailHandler(),
  new ResizeImageHandler(),
  new GeneratePdfHandler(),
  new SendSmsHandler(),
  new PushNotificationHandler(),
  new DataExportHandler(),
];
