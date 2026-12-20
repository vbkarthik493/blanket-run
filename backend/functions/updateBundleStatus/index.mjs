import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand } from "@aws-sdk/lib-dynamodb";

const docClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE_NAME = "bundles";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
};

export const handler = async (event) => {
  try {
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event;
    const {
      bundleId,
      status,
      destinationShelter = "",
      estimatedArrival = "",
    } = body;

    if (!bundleId || !["IN_TRANSIT", "DELIVERED"].includes(status)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: "bundleId and status (IN_TRANSIT or DELIVERED) are required",
        }),
      };
    }

    const nowIso = new Date().toISOString();
    const label =
      status === "IN_TRANSIT"
        ? `En Route to ${destinationShelter || "Shelter"} (In Transit)`
        : `Delivered to ${destinationShelter || "Shelter"}`;

    const res = await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { bundleId },
        UpdateExpression:
          "SET #status = :status, destinationShelter = :dest, estimatedArrival = :eta, updatedAt = :now, timeline = list_append(if_not_exists(timeline, :emptyList), :newEvent)",
        ExpressionAttributeNames: { "#status": "status" },
        ExpressionAttributeValues: {
          ":status": status,
          ":dest": destinationShelter,
          ":eta": estimatedArrival,
          ":now": nowIso,
          ":emptyList": [],
          ":newEvent": [
            {
              step: status,
              label,
              timestamp: nowIso,
              completed: true,
            },
          ],
        },
        ReturnValues: "ALL_NEW",
      })
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        message: `Bundle status updated to ${status}`,
        bundle: res.Attributes,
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