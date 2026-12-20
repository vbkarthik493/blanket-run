import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import crypto from "crypto";

const docClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE_NAME = "users_v2";

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, key] = stored.split(":");

  // Matches resetPassword (salt converted from hex to raw Buffer bytes)
  const bufferHash = crypto.scryptSync(password, Buffer.from(salt, "hex"), 64).toString("hex");
  if (key === bufferHash) return true;

  // Fallback for accounts created by signup (if signup passed salt as a string)
  const stringHash = crypto.scryptSync(password, salt, 64).toString("hex");
  return key === stringHash;
}

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
};

export const handler = async (event) => {
  try {
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event;
    const { email, password, role } = body;

    if (!email || !password || !role) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "email, password, and role are required" }),
      };
    }

    const normalizedEmail = email.trim().toLowerCase();
    const requestedRole = role.trim().toUpperCase();

    const res = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { email: normalizedEmail, role: requestedRole },
      })
    );

    if (!res.Item || !verifyPassword(password, res.Item.passwordHash)) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: "Invalid email, password, or role" }),
      };
    }

    const { passwordHash, ...safeUser } = res.Item;
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        message: "Login successful",
        user: safeUser,
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message }),
    };
  }
};