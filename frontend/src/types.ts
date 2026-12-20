export type UserRole = 'donor' | 'volunteer' | 'need-help';

export type PublicPage =
  | 'home'
  | 'collection-points'
  | 'shelter-needs'
  | 'active-routes'
  | 'about'
  | 'auth';

export type AppView =
  | PublicPage
  | 'donor-dashboard'
  | 'donor-collection-points'
  | 'donor-my-donations'
  | 'volunteer-dashboard'
  | 'volunteer-available-pickups'
  | 'volunteer-my-routes'
  | 'volunteer-shelter-needs'
  | 'needhelp-dashboard'
  | 'needhelp-request-items'
  | 'needhelp-my-requests'
  | 'profile-settings';

export type DonationStatus =
  | 'Available'
  | 'Ready for Pickup'
  | 'Claimed'
  | 'In Transit'
  | 'Delivered';

export type PriorityLevel = 'CRITICAL' | 'HIGH' | 'NORMAL';

export type RouteStatus = 'Claimed' | 'Picked Up' | 'In Transit' | 'Delivered';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export type CollectionPointStatus = 'Open Now' | 'Closing Soon' | 'Closed';

export interface CollectionHub {
  id: string;
  name: string;
  city: string;
  state?: string;
  area?: string;
  pinCode?: string;
  address: string;
  coordinates?: GeoPoint;
  hours: string;
  phone: string;
  blankets: number;
  jackets: number;
  sleepingBags: number;
  distanceKm: number;
  status: CollectionPointStatus;
  acceptedItems: ('Blankets' | 'Jackets' | 'Sleeping Bags')[];
  notes?: string;
  mapX: number; // 0..100 percentage position on vector map
  mapY: number;
}

export interface DonationTimelineStep {
  timestamp: string;
  label: string;
  completed: boolean;
}

export interface DonationRecord {
  id: string;
  donorId?: string;
  donorEmail?: string;
  createdBy?: string;
  volunteerId?: string;
  volunteerEmail?: string;
  claimedBy?: string;
  claimedAt?: string;
  shelterRequestId?: string;
  routeStatus?: string;
  date: string;
  itemType: 'Blankets' | 'Jackets' | 'Sleeping Bags';
  quantity: number;
  hubId: string;
  hubName: string;
  hubCoordinates?: GeoPoint;
  city: string;
  destination: string;
  destinationCoordinates?: GeoPoint;
  pickupPin?: string;
  deliveryPin?: string;
  status: DonationStatus;
  notes?: string;
  eta: string;
  timeline: DonationTimelineStep[];
}

export interface AvailablePickup {
  id: string;
  bundleId: string;
  title: string;
  itemType: 'Blankets' | 'Jackets' | 'Sleeping Bags';
  quantity: number;
  hubName: string;
  hubCity: string;
  hubCoordinates?: GeoPoint;
  destinationShelter: string;
  destinationCity: string;
  destinationCoordinates?: GeoPoint;
  pickupPin?: string;
  deliveryPin?: string;
  estWeightKg: number;
  etaMins: number;
  priority: PriorityLevel;
}

export interface VolunteerRoute {
  id: string;
  bundleId: string;
  volunteerId?: string;
  volunteerEmail?: string;
  claimedBy?: string;
  itemsSummary: string;
  itemCount: number;
  itemType: 'Blankets' | 'Jackets' | 'Sleeping Bags';
  hubName: string;
  hubCity: string;
  hubCoordinates?: GeoPoint;
  destinationShelter: string;
  destinationCity?: string;
  shelterRequestId?: string;
  destinationCoordinates?: GeoPoint;
  priority: PriorityLevel;
  status: RouteStatus;
  pickupPin?: string;
  deliveryPin?: string;
  claimedAt: string;
  completedDate?: string;
  pinCode: string;
  stepIndex: number; // 0..4
}

export interface ShelterRequest {
  id: string;
  requesterId?: string;
  requesterEmail?: string;
  createdBy?: string;
  requesterName: string;
  accountType: 'Shelter / Organisation' | 'Individual / Family';
  city: string;
  area: string;
  coordinates?: GeoPoint;
  deliveryPin?: string;
  blanketsNeeded: number;
  blanketsDelivered: number;
  jacketsNeeded: number;
  jacketsDelivered: number;
  peopleCount: number;
  priority: PriorityLevel;
  status: 'Pending' | 'Pickup Scheduled' | 'Partially Fulfilled' | 'In Transit' | 'Delivered';
  submittedDate: string;
  summary: string;
  notes?: string;
  assignedVolunteer?: string;
  assignedVehicle?: string;
  eta?: string;
  isMine?: boolean;
  timeline: { label: string; detail: string; state: 'done' | 'active' | 'pending' }[];
}

export interface VolunteerProfile {
  fullName: string;
  id: string;
  email: string;
  phone: string;
  dob: string;
  state: string;
  city: string;
  area: string;
  pinCode: string;
  serviceLocation: string;
  serviceLocationCoordinates?: GeoPoint;
  avatarUrl: string;
  joinedDate: string;
  completedDeliveries: number;
  rating: number;
  availabilityType: 'regular' | 'occasional';
  availableDays: string[];
  preferredTimes: string[];
  availableDates: number[];
  transportMode: 'Two-wheeler' | 'Car' | 'Bicycle' | 'Public Transport' | 'Walking';
  maxDistance: 'Within 2 km' | 'Within 5 km' | 'Within 10 km' | 'More than 10 km';
  notifications: {
    nearbyPickups: boolean;
    routeUpdates: boolean;
    deliveryUpdates: boolean;
    announcements: boolean;
  };
}

export interface DonorProfile {
  fullName: string;
  id: string;
  email: string;
  phone: string;
  dob: string;
  state: string;
  city: string;
  area: string;
  pinCode: string;
  fullAddress: string;
  locationCoordinates?: GeoPoint;
  avatarUrl: string;
  joinedDate: string;
  preferredItems: ('Blankets' | 'Winter Jackets' | 'Both')[];
  collectionMethod: ('drop-off' | 'home-pickup')[];
  preferredHubs: string[];
  notes: string;
  notifications: {
    registrationConfirmation: boolean;
    pickupUpdates: boolean;
    deliveryUpdates: boolean;
    completionUpdates: boolean;
    announcements: boolean;
  };
}

export interface NeedHelpProfile {
  fullName: string;
  id: string;
  accountType: 'Individual / Family' | 'Shelter / Organisation';
  organisationName?: string;
  email: string;
  phone: string;
  familyMembers: number;
  state: string;
  city: string;
  area: string;
  pinCode: string;
  fullAddress: string;
  locationCoordinates?: GeoPoint;
  deliveryInstructions: string;
  avatarUrl: string;
  registeredDate: string;
  notifications: {
    requestStatus: boolean;
    volunteerDispatch: boolean;
    arrivalHandover: boolean;
    announcements: boolean;
  };
}

export interface NotificationItem {
  id: string;
  role: UserRole;
  title: string;
  time: string;
  read: boolean;
}

export interface ToastMessage {
  id: string;
  tone: 'success' | 'info' | 'warning' | 'error';
  message: string;
}
