const nodemailer = require("nodemailer");
const dotenv = require("dotenv");
dotenv.config();



const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

transporter.verify((error, success) => {
    if (error) {
        console.log("SMTP CONNECTION ERROR:", error);
    } else {
        console.log("SMTP SERVER IS READY");
    }
});

const sendBookingEmail = async (userEmail, userName, eventTitle) => {
    try{
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: userEmail,
        subject:`Booking confirmed: ${eventTitle}`,
        html:`
        <h2>Hi ${userName}!</h2>
        <p>Your booking for the event <strong>${eventTitle}</strong> has been confirmed.</p>
        <p>Thank you for booking with us!</p>
        `
    };
    await transporter.sendMail(mailOptions);

    console.log('Email sent successfully to', userEmail);
} catch(error){
    console.error('Error sending OTP email:', error);
    throw error;
}
        
    };

    const sendOtpEmail = async (userEmail, otp, type) => {
    try{
        const title = type === "account_verification" ? "Account Verification" : "Event Booking";
        const msg = type === "account_verification" 
        ? 'Please use the following OTP to verify your account'
        : 'Please use the following OTP to confirm your event booking';

        const mailOptions = {
      from: process.env.EMAIL_USER,
      to: userEmail,
      subject: title,
      html:`
      <div style = "font-family: Arial, sans-serif; text-align: center; padding: 20px;">
        <h2 style ="color: #111;">${title}</h2>
        <p style ="color: #555; font-size:16px;">${msg}</p>
        <div style = "margin: 20px auto; padding: 15px; font-size:24px; font-weight: bold; background: #f9f9f9;">
        ${otp}
        </div>
        <p style = "color: #999; font-size: 12px;">This OTP will expire in 5 minutes.</p>
        </div>
      `
    
    
};

await transporter.sendMail(mailOptions);
console.log(`OTP send to ${userEmail} for ${type}`);
} catch(error){
    console.error('Error sending OTP email:', error);
}
    };

    module.exports = { sendBookingEmail, sendOTPEmail: sendOtpEmail };
