import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

const docClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE_NAME = "shelters";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
};

export const handler = async (event) => {
  try {
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event;
    const {
      name = "Individual Request",
      requestType = "INDIVIDUAL", // "SHELTER" or "INDIVIDUAL"
      requestedBy = "",
      address = "",
      city = "",
      neededBlankets = 0,
      neededJackets = 0,
      peopleCount = 1,
      notes = "",
      noShelterTonight = false,
      vulnerableGroup = false,
      zeroBlankets = false,
      lat = null,
      lng = null,
    } = body;

    // Automatic backend priority scoring
    let priorityScore = 0;
    if (noShelterTonight) priorityScore += 40;
    if (vulnerableGroup) priorityScore += 30;
    if (zeroBlankets) priorityScore += 20;
    if (Number(neededBlankets) + Number(neededJackets) >= 15) priorityScore += 10;

    const priority =
      priorityScore >= 70 ? "CRITICAL" : priorityScore >= 40 ? "HIGH" : "NORMAL";

    const nowIso = new Date().toISOString();
    const handoverPin = String(Math.floor(1000 + Math.random() * 9000));

    const item = {
      shelterId: `REQ-${Date.now().toString().slice(-5)}`,
      name: name.trim(),
      requestType,
      requestedBy: requestedBy.trim().toLowerCase(),
      address: address.trim(),
      city: city.trim(),
      neededBlankets: Number(neededBlankets) || 0,
      neededJackets: Number(neededJackets) || 0,
      fulfilledBlankets: 0,
      fulfilledJackets: 0,
      peopleCount: Number(peopleCount) || 1,
      notes: notes.trim(),
      priorityScore,
      priority,
      handoverPin,
      lat: lat !== null && lat !== "" ? Number(lat) : null,
      lng: lng !== null && lng !== "" ? Number(lng) : null,
      status: "PENDING_REVIEW",
      timeline: [
        {
          step: "SUBMITTED",
          label: "Request Submitted for Volunteer Review",
          timestamp: nowIso,
          completed: true,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: item }));

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        message: "Request submitted for review",
        shelter: item,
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