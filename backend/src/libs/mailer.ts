import nodemailer, { Transporter } from "nodemailer";
import SMTPTransport from "nodemailer/lib/smtp-transport";
import Mail, { Attachment } from "nodemailer/lib/mailer";

export class Mailer {
  private customOptions?: SMTPTransport.Options;

  constructor(options?: SMTPTransport.Options) {
    this.customOptions = options;
  }

  private getTransporter(): Transporter {
    if (this.customOptions) {
      return nodemailer.createTransport(this.customOptions);
    }
    const smtpUser = process.env.SMTP_USER || "kajalekarigar@gmail.com";
    const smtpPass = (process.env.SMTP_PASS || process.env.SMTP_PASSWORD || "").trim();

    if (smtpPass) {
      return nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
    }

    return nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 587,
      secure: false,
      auth: {
        user: smtpUser,
        pass: "",
      },
    });
  }

  async sendMail(data: {
    from?: string;
    to: string | Mail.Address[] | string[];
    subject: string;
    text?: string;
    html?: string;
    attachments?: Attachment[];
  }) {
    const fromAddress = data.from || `"QR Management" <kajalekarigar@gmail.com>`;
    const pass = (process.env.SMTP_PASS || process.env.SMTP_PASSWORD || "").trim();

    if (pass) {
      try {
        const transporter = this.getTransporter();
        const info = await transporter.sendMail({
          from: fromAddress,
          ...data,
        });
        console.log(`[Mailer] Live email successfully sent to ${data.to}: Message ID: ${info.messageId}`);
        return info;
      } catch (err) {
        console.error("[Mailer] SMTP delivery attempt failed, falling back to console log:", err);
      }
    } else {
      console.warn(
        "[Mailer] SMTP_PASS not set in backend/.env. Live email dispatch skipped. Running in simulation mode.",
      );
    }

    console.log("==================================================================");
    console.log(`[EMAIL DISPATCH] From: ${fromAddress} -> To: ${data.to}`);
    console.log(`Subject: ${data.subject}`);
    if (data.text) console.log(`Content:\n${data.text}`);
    console.log("==================================================================");
    return { messageId: "simulated-" + Date.now() };
  }
}

export const defaultMailer = new Mailer();
