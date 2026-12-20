import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import crypto from "crypto";

const docClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE_NAME = "users_v2";

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
};

export const handler = async (event) => {
  try {
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event;
    const {
      role,
      fullName,
      email,
      phone,
      address,
      password,
      confirmPassword,
      // Volunteer fields
      availabilityType,
      preferredDays,
      // Need Help fields
      location,
      requesterType,
      organizationName,
      fullAddress,
    } = body;

    if (!role || !fullName || !email || !password) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "role, fullName, email, and password are required" }),
      };
    }

    if (password.length < 8) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Password must contain at least 8 characters" }),
      };
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Passwords do not match" }),
      };
    }

    const normalizedEmail = email.trim().toLowerCase();
    const requestedRole = role.trim().toUpperCase(); // DONOR | VOLUNTEER | NEED_HELP

    // Check only this specific (email + role) combination
    const existing = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { email: normalizedEmail, role: requestedRole },
      })
    );

    if (existing.Item) {
      return {
        statusCode: 409,
        headers,
        body: JSON.stringify({
          error: `An account for this email already exists under the ${requestedRole} role`,
        }),
      };
    }

    const user = {
      email: normalizedEmail,
      role: requestedRole,
      fullName: fullName.trim(),
      phone: phone || "",
      address: address || "",
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    if (requestedRole === "VOLUNTEER") {
      user.availabilityType = availabilityType || "OCCASIONAL";
      user.preferredDays = Array.isArray(preferredDays) ? preferredDays : [];
    }

    if (requestedRole === "NEED_HELP") {
      user.location = location || "";
      user.requesterType = requesterType || "SHELTER";
      user.organizationName = organizationName || "";
      user.fullAddress = fullAddress || address || "";
    }

    await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: user }));

    const { passwordHash, ...safeUser } = user;
    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        message: `${requestedRole} account created successfully`,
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