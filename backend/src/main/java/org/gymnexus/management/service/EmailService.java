package org.gymnexus.management.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.ByteArrayOutputStream;

@Service
public class EmailService {
    private static final Logger logger = LoggerFactory.getLogger(EmailService.class);

    @Autowired
    private JavaMailSender mailSender;

    @Async
    public void sendWelcomeEmailWithQR(String toEmail, String memberName, String qrCodeData, String planName, String amount, String registrationDate) {
        try {
            QRCodeWriter qrCodeWriter = new QRCodeWriter();
            BitMatrix bitMatrix = qrCodeWriter.encode(qrCodeData, BarcodeFormat.QR_CODE, 300, 300);
            ByteArrayOutputStream pngOutputStream = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(bitMatrix, "PNG", pngOutputStream);
            byte[] qrBytes = pngOutputStream.toByteArray();

            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Welcome to Gym Nexus! Your Access Pass");

            String htmlBody = "<div style='font-family: Arial, sans-serif; color: #333;'>"
                    + "<h2 style='color: #2b3674;'>Welcome to the Elite, " + memberName + "! ⚡</h2>"
                    + "<p>Your registration is complete. We are thrilled to have you join our community.</p>"
                    + "<table style='background: #f4f7fe; padding: 15px; border-radius: 10px; width: 100%; max-width: 400px;'>"
                    + "<tr><td><strong>Registration Date:</strong></td><td>" + registrationDate + "</td></tr>"
                    + "<tr><td><strong>Plan Selected:</strong></td><td>" + planName + "</td></tr>"
                    + "<tr><td><strong>Amount Paid:</strong></td><td>₹" + amount + "</td></tr>"
                    + "</table>"
                    + "<br/>"
                    + "<p>Attached to this email is your <b>Unique Access QR Code</b>.</p>"
                    + "<p>Please keep this QR code saved on your phone. You will need to scan it at the front desk to mark your daily attendance.</p>"
                    + "<br/>"
                    + "<p>Stay fit,<br/><b>Gym Nexus Team</b></p>"
                    + "</div>";

            helper.setText(htmlBody, true);
            helper.addAttachment("GymNexus_AccessPass.png", new ByteArrayResource(qrBytes));

            mailSender.send(message);
        } catch (Exception e) {
            logger.warn("Failed to send welcome email to {}", toEmail, e);
        }
    }

    @Async
    public void sendReminderEmail(String toEmail, String memberName, int daysLeft, String expiryDate) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Action Required: Your NEXUS Membership Expires in " + daysLeft + " Days");

            String htmlBody = "<div style='font-family: Arial, sans-serif; color: #333; max-width: 500px; margin: auto; border: 1px solid #e2e8f0; padding: 20px; border-radius: 12px;'>"
                    + "<h2 style='color: #f59e0b;'>Membership Expiring Soon ⚠️</h2>"
                    + "<p>Hi <b>" + memberName + "</b>,</p>"
                    + "<p>This is a quick automated reminder that your current gym membership at NEXUS is scheduled to expire on <b>" + expiryDate + "</b> (" + daysLeft + " days from now).</p>"
                    + "<p>To ensure uninterrupted access to the gym and your coach, please renew your plan at the front desk or via your online portal.</p>"
                    + "<br/><p>Keep pushing your limits!<br/><b>NEXUS Gym Management</b></p>"
                    + "</div>";

            helper.setText(htmlBody, true);
            mailSender.send(message);
        } catch (Exception e) {
            logger.warn("Failed to send reminder email to {}", toEmail, e);
        }
    }

    @Async
    public void sendExpiredEmail(String toEmail, String memberName) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Your NEXUS Membership Has Expired");

            String htmlBody = "<div style='font-family: Arial, sans-serif; color: #333; max-width: 500px; margin: auto; border: 1px solid #e2e8f0; padding: 20px; border-radius: 12px;'>"
                    + "<h2 style='color: #e74c3c;'>Membership Expired 🔴</h2>"
                    + "<p>Hi <b>" + memberName + "</b>,</p>"
                    + "<p>Your membership plan at NEXUS Gym has officially expired as of today.</p>"
                    + "<p>Your profile has been temporarily archived. To reactivate your account and get back to the grind, please visit the front desk to select a new plan.</p>"
                    + "<br/><p>We hope to see you back in the gym soon!<br/><b>NEXUS Gym Management</b></p>"
                    + "</div>";

            helper.setText(htmlBody, true);
            mailSender.send(message);
        } catch (Exception e) {
            logger.warn("Failed to send expired email to {}", toEmail, e);
        }
    }
}
