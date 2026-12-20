import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

const docClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const BUNDLES_TABLE = "bundles";
const NOTIFICATIONS_TABLE = "notifications";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
};

export const handler = async (event) => {
  try {
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event;
    const {
      itemType,
      quantity,
      collectionPoint,
      city = "",
      donorId = "",
      donorEmail = "",
      donorName = "",
      createdBy = "",
      notes = "",
    } = body;

    if (!itemType || !quantity || !collectionPoint) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: "itemType, quantity, and collectionPoint are required",
        }),
      };
    }

    const normalizedDonorEmail =
      typeof donorEmail === "string" ? donorEmail.trim().toLowerCase() : "";
    if (!normalizedDonorEmail) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "donorEmail is required" }),
      };
    }

    const normalizedDonorId =
      typeof donorId === "string" && donorId.trim()
        ? donorId.trim()
        : normalizedDonorEmail;
    const normalizedCreatedBy =
      typeof createdBy === "string" && createdBy.trim()
        ? createdBy.trim()
        : normalizedDonorId;
    const nowIso = new Date().toISOString();
    const item = {
      bundleId: `B-${Date.now().toString().slice(-5)}`,
      itemType: itemType.trim(),
      quantity: Number(quantity),
      collectionPoint: collectionPoint.trim(),
      city: city.trim(),
      donorId: normalizedDonorId,
      donorEmail: normalizedDonorEmail,
      donorName: donorName.trim(),
      createdBy: normalizedCreatedBy,
      notes: notes.trim(),
      status: "AVAILABLE",
      claimedBy: "",
      timeline: [
        {
          step: "REGISTERED",
          label: `Registered by Donor at ${collectionPoint.trim()}`,
          timestamp: nowIso,
          completed: true,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await docClient.send(
      new PutCommand({ TableName: BUNDLES_TABLE, Item: item })
    );

    // Notify volunteers about the new donation bundle
    const notifItem = {
      notificationId: `NTF-${Date.now()}`,
      type: "NEW_BUNDLE",
      bundleId: item.bundleId,
      collectionPoint: item.collectionPoint,
      city: item.city || "",
      message: `New donation: ${item.quantity} ${item.itemType} ready at ${item.collectionPoint}`,
      read: false,
      createdAt: nowIso,
    };

    await docClient.send(
      new PutCommand({ TableName: NOTIFICATIONS_TABLE, Item: notifItem })
    );

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        message: "Donation registered and volunteers notified",
        bundle: item,
        notification: notifItem,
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