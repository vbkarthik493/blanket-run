import { randomInt } from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';
import nodemailer from 'nodemailer';

const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
  'Content-Type': 'application/json',
};

function respond(statusCode, body) {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(body),
  };
}

function readBody(event) {
  if (!event?.body) return {};
  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : event.body;
  return typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;
}

export const handler = async (event) => {
  const method = event?.requestContext?.http?.method ?? event?.httpMethod;
  if (method === 'OPTIONS') return respond(200, {});
  if (method !== 'POST') return respond(405, { success: false, error: 'Method not allowed.' });

  let payload;
  try {
    payload = readBody(event);
  } catch {
    return respond(400, { success: false, error: 'Request body must be valid JSON.' });
  }

  const email = typeof payload?.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return respond(400, { success: false, error: 'A valid email address is required.' });
  }

  const smtpEmail = process.env.SMTP_EMAIL;
  const smtpAppPassword = process.env.SMTP_APP_PASSWORD;
  if (!smtpEmail || !smtpAppPassword) {
    console.error('Password reset email is not configured.');
    return respond(500, { success: false, error: 'Password reset is temporarily unavailable.' });
  }

  const usersTable = process.env.USERS_TABLE || 'users_v2';
  const otpTable = process.env.OTP_TABLE || 'BlanketRunOtps';

  try {
    const userResult = await dynamo.send(new QueryCommand({
      TableName: usersTable,
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: { ':email': email },
      Limit: 1,
      ConsistentRead: true,
    }));

    if (!userResult.Items?.length) {
      return respond(200, {
        success: true,
        message: 'If an account exists for this email, password reset instructions have been sent.',
      });
    }
  } catch (error) {
    console.error('Unable to look up password reset account:', error);
    return respond(500, { success: false, error: 'Password reset is temporarily unavailable.' });
  }

  const otp = String(randomInt(100000, 1000000));
  const expiresAt = Date.now() + 10 * 60 * 1000;

  try {
    await dynamo.send(new PutCommand({
      TableName: otpTable,
      Item: { email, otp, expiresAt },
    }));
  } catch (error) {
    console.error('Unable to save password reset OTP:', error);
    return respond(500, { success: false, error: 'Password reset is temporarily unavailable.' });
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: smtpEmail, pass: smtpAppPassword },
    });

    await transporter.sendMail({
      from: `"Blanket Run" <${smtpEmail}>`,
      to: email,
      subject: 'Your Blanket Run password reset code',
      text: `Your password reset code is ${otp}. It expires in 10 minutes.`,
      html: `<p>Your Blanket Run password reset code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p><p>This code expires in 10 minutes.</p>`,
    });
  } catch (error) {
    console.error('Unable to send password reset email:', error);
    try {
      await dynamo.send(new DeleteCommand({
        TableName: otpTable,
        Key: { email },
        ConditionExpression: '#otp = :otp',
        ExpressionAttributeNames: { '#otp': 'otp' },
        ExpressionAttributeValues: { ':otp': otp },
      }));
    } catch (cleanupError) {
      console.error('Unable to remove unsent password reset OTP:', cleanupError);
    }
    return respond(502, { success: false, error: 'Unable to send the password reset email. Please try again.' });
  }

  return respond(200, {
    success: true,
    message: 'If an account exists for this email, password reset instructions have been sent.',
  });
};
