import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  QueryCommand,
  TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb';

const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const scryptAsync = promisify(scrypt);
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

async function hashPassword(password) {
  const salt = randomBytes(16);
  const derivedKey = await scryptAsync(password, salt, 64);
  return `${salt.toString('hex')}:${Buffer.from(derivedKey).toString('hex')}`;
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
  const otp = typeof payload?.otp === 'string' ? payload.otp.trim() : '';
  const newPassword = typeof payload?.newPassword === 'string' ? payload.newPassword : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return respond(400, { success: false, error: 'A valid email address is required.' });
  }
  if (!/^\d{6}$/.test(otp)) {
    return respond(400, { success: false, error: 'A valid 6-digit OTP is required.' });
  }
  if (newPassword.length < 8) {
    return respond(400, { success: false, error: 'The new password must be at least 8 characters.' });
  }

  const usersTable = process.env.USERS_TABLE || 'users_v2';
  const otpTable = process.env.OTP_TABLE || 'BlanketRunOtps';

  let otpItem;
  try {
    const result = await dynamo.send(new GetCommand({
      TableName: otpTable,
      Key: { email },
      ConsistentRead: true,
    }));
    otpItem = result.Item;
  } catch (error) {
    console.error('Unable to read password reset OTP:', error);
    return respond(500, { success: false, error: 'Password reset is temporarily unavailable.' });
  }

  const submittedOtp = Buffer.from(otp);
  const storedOtp = typeof otpItem?.otp === 'string' ? Buffer.from(otpItem.otp) : Buffer.alloc(0);
  if (
    !otpItem ||
    storedOtp.length !== submittedOtp.length ||
    !timingSafeEqual(storedOtp, submittedOtp) ||
    typeof otpItem.expiresAt !== 'number' ||
    otpItem.expiresAt <= Date.now()
  ) {
    return respond(400, { success: false, error: 'The OTP is invalid or expired.' });
  }

  let userItems = [];
  let lastEvaluatedKey;
  try {
    do {
      const result = await dynamo.send(new QueryCommand({
        TableName: usersTable,
        KeyConditionExpression: 'email = :email',
        ExpressionAttributeValues: { ':email': email },
        ConsistentRead: true,
        ...(lastEvaluatedKey ? { ExclusiveStartKey: lastEvaluatedKey } : {}),
      }));
      userItems = userItems.concat(result.Items ?? []);
      lastEvaluatedKey = result.LastEvaluatedKey;
    } while (lastEvaluatedKey);
  } catch (error) {
    console.error('Unable to find password reset account:', error);
    return respond(500, { success: false, error: 'Password reset is temporarily unavailable.' });
  }

  if (userItems.length === 0) {
    return respond(400, { success: false, error: 'The OTP is invalid or expired.' });
  }
  if (userItems.length > 99) {
    console.error('Password reset account exceeds the DynamoDB transaction item limit.');
    return respond(500, { success: false, error: 'Password reset is temporarily unavailable.' });
  }

  let passwordHash;
  try {
    passwordHash = await hashPassword(newPassword);
  } catch (error) {
    console.error('Unable to hash reset password:', error);
    return respond(500, { success: false, error: 'Password reset is temporarily unavailable.' });
  }

  try {
    await dynamo.send(new TransactWriteCommand({
      TransactItems: [
        ...userItems.map((userItem) => ({
          Update: {
            TableName: usersTable,
            Key: { email, role: userItem.role },
            UpdateExpression: 'SET #passwordHash = :passwordHash',
            ConditionExpression: 'attribute_exists(#email) AND attribute_exists(#role)',
            ExpressionAttributeNames: {
              '#email': 'email',
              '#role': 'role',
              '#passwordHash': 'passwordHash',
            },
            ExpressionAttributeValues: { ':passwordHash': passwordHash },
          },
        })),
        {
          Delete: {
            TableName: otpTable,
            Key: { email },
            ConditionExpression: '#otp = :otp AND #expiresAt > :now',
            ExpressionAttributeNames: {
              '#otp': 'otp',
              '#expiresAt': 'expiresAt',
            },
            ExpressionAttributeValues: {
              ':otp': otp,
              ':now': Date.now(),
            },
          },
        },
      ],
    }));
  } catch (error) {
    if (error?.name === 'TransactionCanceledException' || error?.name === 'ConditionalCheckFailedException') {
      return respond(400, { success: false, error: 'The OTP is invalid or expired.' });
    }
    console.error('Unable to update password:', error);
    return respond(500, { success: false, error: 'Password reset is temporarily unavailable.' });
  }

  return respond(200, { success: true, message: 'Password reset successfully.' });
};
