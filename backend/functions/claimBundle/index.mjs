import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand } from "@aws-sdk/lib-dynamodb";

const docClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE_NAME = "bundles";
const CLAIM_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
};

export const handler = async (event) => {
  try {
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event;
    const { bundleId, volunteerId, volunteerEmail, shelterRequestId, quantity = 1 } = body;

    if (!bundleId || !volunteerId || !volunteerEmail) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: "bundleId, volunteerId, and volunteerEmail are required",
        }),
      };
    }

    const reqQty = Number(quantity);
    if (reqQty <= 0) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "quantity must be greater than 0" }),
      };
    }

    const email = volunteerEmail.trim().toLowerCase();
    const nowIso = new Date().toISOString();
    const expiryCutoffIso = new Date(Date.now() - CLAIM_TTL_MS).toISOString();
    const updateFields = [
      "#status = :claimedStatus",
      "volunteerId = :volunteerId",
      "volunteerEmail = :volunteerEmail",
      "claimedBy = :volunteerEmail",
      "claimedAt = :now",
      "updatedAt = :now",
      "timeline = list_append(if_not_exists(timeline, :emptyList), :newEvent)",
    ];
    const expressionValues = {
      ":reqQty": reqQty,
      ":claimedStatus": "CLAIMED",
      ":available": "AVAILABLE",
      ":volunteerId": String(volunteerId).trim(),
      ":volunteerEmail": email,
      ":now": nowIso,
      ":expiryCutoff": expiryCutoffIso,
      ":emptyList": [],
      ":newEvent": [
        {
          step: "CLAIMED",
          label: `Claimed by Volunteer (${email})`,
          timestamp: nowIso,
          completed: true,
        },
      ],
    };
    if (typeof shelterRequestId === "string" && shelterRequestId.trim()) {
      updateFields.push("shelterRequestId = :shelterRequestId");
      expressionValues[":shelterRequestId"] = shelterRequestId.trim();
    }

    const res = await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { bundleId },
        UpdateExpression: `SET ${updateFields.join(", ")}`,
        ConditionExpression:
          "attribute_exists(bundleId) AND quantity >= :reqQty AND (attribute_not_exists(donorEmail) OR donorEmail <> :volunteerEmail) AND (#status = :available OR (#status = :claimedStatus AND claimedAt < :expiryCutoff))",
        ExpressionAttributeNames: { "#status": "status" },
        ExpressionAttributeValues: expressionValues,
        ReturnValues: "ALL_NEW",
      })
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        message: "Bundle claimed successfully",
        bundle: res.Attributes,
      }),
    };
  } catch (err) {
    if (err.name === "ConditionalCheckFailedException") {
      return {
        statusCode: 409,
        headers,
        body: JSON.stringify({
          error:
            "This bundle is already claimed, does not have enough stock, or belongs to your own account.",
        }),
      };
    }
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message }),
    };
  }
};