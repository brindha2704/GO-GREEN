
import "server-only";
import nodemailer from "nodemailer";

const host = process.env.SMTP_HOST || "smtp.gmail.com";
const port = Number(process.env.SMTP_PORT || 465);

const user = process.env.SMTP_USER || "brindhamdk1@gmail.com";
const pass = process.env.SMTP_PASS || "cvuh vjrp ktdz gziw";
const from = process.env.SMTP_FROM || "brindhamdk1@gmail.com";

if (!user || !pass || !from) {
  throw new Error(
    "Missing SMTP settings. Check SMTP_USER, SMTP_PASS, and SMTP_FROM in .env.local."
  );
}

export const mailer = nodemailer.createTransport({
  host,
  port,
  secure: port === 465,
  auth: {
    user,
    pass,
  },
});

export async function testSmtpConnection() {
  await mailer.verify();
}

export async function sendOtpEmail(email: string, otp: string) {
  if (!/^\d{6}$/.test(otp)) {
    throw new Error("Invalid OTP format.");
  }

  await mailer.sendMail({
    from: {
      name: "GO-GREEN SHOP",
      address: from,
    },
    to: email,
    subject: "Verify your GO-GREEN SHOP account",
    text: `Your GO-GREEN SHOP verification code is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; color: #123b25; background: #f7faf5; border-radius: 12px;">
        <h2 style="color: #176b3a;">GO-GREEN SHOP</h2>
        <p>Thank you for creating your account.</p>
        <p>Use the verification code below to verify your email address:</p>
        <div style="background: #e7f2e8; padding: 18px; text-align: center; border-radius: 8px;">
          <h1 style="letter-spacing: 8px; margin: 0; color: #176b3a;">${otp}</h1>
        </div>
        <p>This code expires in 5 minutes.</p>
        <p style="font-size: 13px; color: #555;">For your security, do not share this code with anyone.</p>
      </div>
    `,
  });
}
