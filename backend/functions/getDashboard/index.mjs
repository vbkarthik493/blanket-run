import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";

const docClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
};

const priorityRank = { URGENT: 3, HIGH: 2, MEDIUM: 1, NORMAL: 0 };
const CLAIM_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

function sortByPriority(list) {
  return [...list].sort((a, b) => {
    const scoreA =
      typeof a.priorityScore === "number"
        ? a.priorityScore
        : priorityRank[a.priority] ?? 0;
    const scoreB =
      typeof b.priorityScore === "number"
        ? b.priorityScore
        : priorityRank[b.priority] ?? 0;

    if (scoreB !== scoreA) return scoreB - scoreA;
    return new Date(a.updatedAt || 0) - new Date(b.updatedAt || 0);
  });
}

export const handler = async () => {
  try {
    const [bundlesRes, sheltersRes] = await Promise.all([
      docClient.send(new ScanCommand({ TableName: "bundles" })),
      docClient.send(new ScanCommand({ TableName: "shelters" })),
    ]);

    const now = Date.now();
    const bundles = (bundlesRes.Items || []).map((b) => {
      const claimAge = b.claimedAt ? now - new Date(b.claimedAt).getTime() : 0;
      const isExpiredHold = b.status === "CLAIMED" && claimAge > CLAIM_TTL_MS;
      return {
        ...b,
        effectiveStatus: isExpiredHold ? "AVAILABLE" : b.status,
        isExpiredHold,
      };
    });

    const shelters = sortByPriority(sheltersRes.Items || []).map((s) => {
      // Never expose the handover PIN on the public dashboard
      const { handoverPin, ...safeShelter } = s;
      return safeShelter;
    });

    const individualQueue = shelters.filter(
      (s) => s.requesterType === "INDIVIDUAL"
    );
    const shelterQueue = shelters.filter(
      (s) => s.requesterType !== "INDIVIDUAL"
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        bundles,
        shelters,
        queues: {
          rapidIndividuals: individualQueue,
          bulkShelters: shelterQueue,
        },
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