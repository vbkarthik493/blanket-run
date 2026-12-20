import type { DonationRecord, ShelterRequest } from '../types';

export interface TrackedShelterRequest {
  request: ShelterRequest;
  bundles: DonationRecord[];
  activeBundle?: DonationRecord;
  status: ShelterRequest['status'];
  assignedVolunteer?: string;
  currentBundleStatus: string;
  timeline: ShelterRequest['timeline'];
}

export function filterShelterRequestsForUser(
  requests: ShelterRequest[],
  identifiers: Array<string | undefined>,
): ShelterRequest[] {
  const identityKeys = new Set(
    identifiers
      .filter((identifier): identifier is string => Boolean(identifier?.trim()))
      .map((identifier) => identifier.trim().toLowerCase()),
  );
  return requests.filter((request) =>
    [request.requesterId, request.requesterEmail, request.createdBy].some(
      (identifier) => Boolean(identifier && identityKeys.has(identifier.trim().toLowerCase())),
    ),
  );
}

export function trackShelterRequest(
  request: ShelterRequest,
  donations: DonationRecord[],
): TrackedShelterRequest {
  const bundles = donations.filter((donation) => donation.shelterRequestId === request.id);
  const inTransit = bundles.some((bundle) => bundle.status === 'In Transit');
  const pickedUp = bundles.some((bundle) => bundle.routeStatus === 'PICKED UP');
  const claimed = bundles.some((bundle) => bundle.status === 'Claimed');
  const deliveredCount = bundles.filter((bundle) => bundle.status === 'Delivered').length;
  const allDelivered = bundles.length > 0 && deliveredCount === bundles.length;

  let status = request.status;
  if (allDelivered) status = 'Delivered';
  else if (inTransit) status = 'In Transit';
  else if (claimed) status = 'Pickup Scheduled';
  else if (deliveredCount > 0) status = 'Partially Fulfilled';
  else if (bundles.length > 0) status = 'Pending';

  const activeBundle = bundles.find((bundle) => bundle.status === 'In Transit')
    ?? bundles.find((bundle) => bundle.routeStatus === 'PICKED UP')
    ?? bundles.find((bundle) => bundle.status === 'Claimed')
    ?? bundles.find((bundle) => bundle.status !== 'Delivered')
    ?? bundles[0];
  const assignedVolunteer = activeBundle?.volunteerEmail
    || activeBundle?.claimedBy
    || request.assignedVolunteer;

  const stage = status === 'Delivered' ? 4
    : status === 'In Transit' ? 3
      : status === 'Pickup Scheduled' || status === 'Partially Fulfilled' ? 2
        : 0;
  const claimedAt = activeBundle?.claimedAt
    ? new Date(activeBundle.claimedAt).toLocaleString()
    : 'Volunteer assigned';
  const hasVolunteerClaim = claimed || pickedUp || inTransit || allDelivered;
  const timeline: ShelterRequest['timeline'] = [
    { label: 'Request Submitted', detail: request.submittedDate, state: 'done' },
    {
      label: 'Volunteer Claim',
      detail: hasVolunteerClaim ? claimedAt : 'Awaiting volunteer claim',
      state: hasVolunteerClaim ? 'done' : 'active',
    },
    {
      label: 'Pickup Scheduled',
      detail: pickedUp || inTransit || allDelivered
        ? 'Items picked up'
        : claimed
          ? 'Current route stage'
          : 'Pending pickup',
      state: pickedUp || inTransit || allDelivered ? 'done' : claimed ? 'active' : 'pending',
    },
    {
      label: 'In Transit',
      detail: stage >= 4 ? 'Delivery completed' : stage === 3 ? 'Bundle is in transit' : 'Pending dispatch',
      state: stage >= 4 ? 'done' : stage === 3 ? 'active' : 'pending',
    },
    {
      label: 'Delivered',
      detail: stage === 4 ? 'Bundle delivery confirmed' : 'Awaiting delivery confirmation',
      state: stage === 4 ? 'done' : 'pending',
    },
  ];

  return {
    request: {
      ...request,
      status,
      assignedVolunteer,
      blanketsDelivered: Math.max(
        request.blanketsDelivered,
        bundles
          .filter((bundle) => bundle.status === 'Delivered' && bundle.itemType === 'Blankets')
          .reduce((total, bundle) => total + bundle.quantity, 0),
      ),
      jacketsDelivered: Math.max(
        request.jacketsDelivered,
        bundles
          .filter((bundle) => bundle.status === 'Delivered' && bundle.itemType === 'Jackets')
          .reduce((total, bundle) => total + bundle.quantity, 0),
      ),
      timeline,
    },
    bundles,
    activeBundle,
    status,
    assignedVolunteer,
    currentBundleStatus: inTransit
      ? 'In Transit'
      : pickedUp
        ? 'Picked Up'
      : claimed
        ? 'Pickup Scheduled'
        : allDelivered
          ? 'Delivered'
          : bundles.length > 0
            ? 'Awaiting Volunteer'
            : status,
    timeline,
  };
}
