import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  AppView,
  AvailablePickup,
  CollectionHub,
  DonationRecord,
  DonorProfile,
  GeoPoint,
  NeedHelpProfile,
  NotificationItem,
  PriorityLevel,
  RouteStatus,
  ShelterRequest,
  ToastMessage,
  UserRole,
  VolunteerProfile,
  VolunteerRoute,
} from '../types';
import {
  INITIAL_DONATIONS,
  INITIAL_DONOR_PROFILE,
  INITIAL_HUBS,
  INITIAL_NEEDHELP_PROFILE,
  INITIAL_NOTIFICATIONS,
  INITIAL_PICKUPS,
  INITIAL_SHELTER_REQUESTS,
  INITIAL_VOLUNTEER_PROFILE,
  INITIAL_VOLUNTEER_ROUTES,
} from '../data/seedData';

import { AUTH_TOKEN_STORAGE_KEY, blanketApi } from '../services/api';

interface PersistedData {
  hubs: CollectionHub[];
  donations: DonationRecord[];
  pickups: AvailablePickup[];
  volunteerRoutes: VolunteerRoute[];
  shelterRequests: ShelterRequest[];
  volunteerProfile: VolunteerProfile;
  donorProfile: DonorProfile;
  needHelpProfile: NeedHelpProfile;
  notifications: NotificationItem[];
}

function generatePin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function readPin(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value !== 'string' && typeof value !== 'number') continue;
    const digits = String(value).trim();
    if (/^\d{1,4}$/.test(digits)) return digits.padStart(4, '0');
  }
  return undefined;
}

function responsePin(response: unknown, ...keys: string[]): string | undefined {
  if (!response || typeof response !== 'object') return undefined;
  const result = response as Record<string, unknown>;
  const records = [
    result,
    result.bundle,
    result.pickup,
    result.shelter,
    result.data,
  ].filter((value): value is Record<string, unknown> => Boolean(value) && typeof value === 'object');
  return readPin(...records.flatMap((record) => keys.map((key) => record[key])));
}

function shelterRequestStatus(status: unknown): ShelterRequest['status'] {
  const normalized = String(status || '').toUpperCase().replace(/[_-]+/g, ' ');
  if (normalized === 'DELIVERED') return 'Delivered';
  if (normalized === 'IN TRANSIT') return 'In Transit';
  if (normalized === 'PICKUP SCHEDULED' || normalized === 'CLAIMED') return 'Pickup Scheduled';
  if (normalized === 'PARTIALLY FULFILLED') return 'Partially Fulfilled';
  return 'Pending';
}

function mergeClaimedVolunteerRoutes(
  existingRoutes: VolunteerRoute[],
  bundles: Record<string, any>[],
  donations: DonationRecord[],
): VolunteerRoute[] {
  const routesByBundle = new Map(existingRoutes.map((route) => [route.bundleId, route]));
  const donationsById = new Map(donations.map((donation) => [donation.id, donation]));

  for (const bundle of bundles) {
    const bundleId = String(bundle.bundleId || '');
    const donation = donationsById.get(bundleId);
    if (!bundleId || !donation) continue;

    const rawStatus = String(bundle.effectiveStatus || bundle.status || '')
      .toUpperCase()
      .replace(/[_-]+/g, ' ');
    const status: VolunteerRoute['status'] | undefined =
      rawStatus === 'DELIVERED'
        ? 'Delivered'
        : rawStatus === 'IN TRANSIT'
          ? 'In Transit'
          : rawStatus === 'PICKED UP'
            ? 'Picked Up'
            : rawStatus === 'CLAIMED'
              ? 'Claimed'
              : undefined;
    if (!status) continue;

    const volunteerId = bundle.volunteerId == null ? undefined : String(bundle.volunteerId);
    const volunteerEmail = typeof bundle.volunteerEmail === 'string'
      ? bundle.volunteerEmail.trim().toLowerCase()
      : undefined;
    const claimedBy = typeof bundle.claimedBy === 'string' ? bundle.claimedBy.trim() : volunteerEmail;
    if (!volunteerId && !volunteerEmail && !claimedBy) continue;

    const existing = routesByBundle.get(bundleId);
    const route: VolunteerRoute = {
      ...existing,
      id: existing?.id || String(bundle.routeId || `R-${bundleId}`),
      bundleId,
      volunteerId,
      volunteerEmail,
      claimedBy,
      itemsSummary: `${donation.quantity} ${donation.itemType}`,
      itemCount: donation.quantity,
      itemType: donation.itemType,
      hubName: donation.hubName,
      hubCity: donation.city,
      hubCoordinates: donation.hubCoordinates,
      destinationShelter: donation.destination,
      destinationCity: donation.city,
      destinationCoordinates: donation.destinationCoordinates,
      shelterRequestId: donation.shelterRequestId ?? existing?.shelterRequestId,
      priority: donation.quantity >= 10 ? 'CRITICAL' : 'HIGH',
      status,
      pickupPin: donation.pickupPin ?? existing?.pickupPin,
      deliveryPin: donation.deliveryPin ?? existing?.deliveryPin,
      claimedAt: String(bundle.claimedAt || existing?.claimedAt || new Date().toISOString()),
      pinCode: donation.deliveryPin ?? existing?.pinCode ?? '',
      stepIndex: status === 'Delivered' ? 4 : status === 'In Transit' ? 3 : status === 'Picked Up' ? 2 : 1,
    };
    routesByBundle.set(bundleId, route);
  }

  return Array.from(routesByBundle.values());
}

function ensurePersistedPins(data: PersistedData): PersistedData {
  const donations = data.donations.map((donation) => ({
    ...donation,
    pickupPin: readPin(donation.pickupPin) ?? generatePin(),
    deliveryPin: readPin(donation.deliveryPin),
  }));
  const donationsById = new Map(donations.map((donation) => [donation.id, donation]));
  const shelterRequests = data.shelterRequests.map((request) => ({
    ...request,
    deliveryPin: readPin(request.deliveryPin) ?? generatePin(),
  }));
  const pickups = data.pickups.map((pickup) => ({
    ...pickup,
    pickupPin:
      readPin(pickup.pickupPin) ??
      donationsById.get(pickup.bundleId)?.pickupPin ??
      generatePin(),
    deliveryPin:
      readPin(pickup.deliveryPin) ??
      donationsById.get(pickup.bundleId)?.deliveryPin,
  }));
  const volunteerRoutes = data.volunteerRoutes.map((route) => ({
    ...route,
    pickupPin:
      readPin(route.pickupPin) ??
      donationsById.get(route.bundleId)?.pickupPin ??
      generatePin(),
    deliveryPin:
      readPin(route.deliveryPin, route.pinCode) ??
      generatePin(),
    pinCode: readPin(route.deliveryPin, route.pinCode) ?? generatePin(),
  }));

  return { ...data, donations, pickups, shelterRequests, volunteerRoutes };
}

const STORAGE_KEY = 'blanket-run-state-v1';

function loadInitialData(): PersistedData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedData>;
      if (parsed.hubs && parsed.donations && parsed.volunteerRoutes && parsed.shelterRequests) {
        return ensurePersistedPins({
          hubs: parsed.hubs,
          donations: parsed.donations,
          pickups: parsed.pickups ?? INITIAL_PICKUPS,
          volunteerRoutes: parsed.volunteerRoutes,
          shelterRequests: parsed.shelterRequests,
          volunteerProfile: parsed.volunteerProfile ?? INITIAL_VOLUNTEER_PROFILE,
          donorProfile: parsed.donorProfile ?? INITIAL_DONOR_PROFILE,
          needHelpProfile: parsed.needHelpProfile ?? INITIAL_NEEDHELP_PROFILE,
          notifications: parsed.notifications ?? INITIAL_NOTIFICATIONS,
        });
      }
    }
  } catch {
    // Ignore storage read errors and fall back to seed data
  }
  return ensurePersistedPins({
    hubs: INITIAL_HUBS,
    donations: INITIAL_DONATIONS,
    pickups: INITIAL_PICKUPS,
    volunteerRoutes: INITIAL_VOLUNTEER_ROUTES,
    shelterRequests: INITIAL_SHELTER_REQUESTS,
    volunteerProfile: INITIAL_VOLUNTEER_PROFILE,
    donorProfile: INITIAL_DONOR_PROFILE,
    needHelpProfile: INITIAL_NEEDHELP_PROFILE,
    notifications: INITIAL_NOTIFICATIONS,
  });
}

interface SignupPayload {
  role: UserRole;
  fullName: string;
  email: string;
  password: string;
  phone: string;
  address: string;
  coordinates?: GeoPoint;
  city?: string;
  organisationName?: string;
  needHelpSubType?: 'Shelter / Organisation' | 'Individual / Family';
  availabilityType?: 'regular' | 'occasional';
  availableDays?: string[];
  availableDates?: number[];
}

interface AuthenticatedUser {
  id?: string;
  name: string;
  email: string;
  role: UserRole;
}

interface AuthResponse {
  success?: boolean;
  authenticated?: boolean;
  message?: string;
  error?: string;
  token?: string;
  authToken?: string;
  accessToken?: string;
  access_token?: string;
  user?: Record<string, unknown>;
  currentUser?: Record<string, unknown>;
  profile?: Record<string, unknown>;
  [key: string]: unknown;
}

interface NewHubInput {
  name: string;
  address: string;
  coordinates?: GeoPoint;
  city: string;
  state?: string;
  hours: string;
  phone: string;
  acceptedItems: ('Blankets' | 'Jackets' | 'Sleeping Bags')[];
  notes?: string;
}

interface NewRequestInput {
  blankets: number;
  jackets: number;
  peopleCount: number;
  address: string;
  coordinates?: GeoPoint;
  city: string;
  notes?: string;
  noShelterTonight: boolean;
  vulnerableMembers: boolean;
  zeroBlankets: boolean;
}

interface AppContextValue {
  view: AppView;
  setView: (view: AppView) => void;
  activePublicSection: 'home' | 'collection-points' | 'shelter-needs' | 'active-routes' | 'about';
  setActivePublicSection: (section: 'home' | 'collection-points' | 'shelter-needs' | 'active-routes' | 'about') => void;
  scrollToPublicSection: (section: 'home' | 'collection-points' | 'shelter-needs' | 'active-routes' | 'about') => void;
  isAuthenticated: boolean;
  currentUser: AuthenticatedUser | null;
  authToken: string | null;
  isLoadingLiveData: boolean;
  isRefreshingLiveData: boolean;
  refreshLiveData: () => Promise<void>;
  activeRole: UserRole | null;
  authInitialTab: 'signin' | 'signup';
  authInitialRole: UserRole;
  openAuth: (tab?: 'signin' | 'signup', role?: UserRole) => void;
  login: (email: string, password: string, role: UserRole) => Promise<void>;
  signup: (payload: SignupPayload) => Promise<void>;
  logout: () => void;
  deleteAccount: () => void;

  selectedDonateHubId: string | null;
  setSelectedDonateHubId: (id: string | null) => void;

  hubs: CollectionHub[];
  donations: DonationRecord[];
  donorDonations: DonationRecord[];
  pickups: AvailablePickup[];
  volunteerRoutes: VolunteerRoute[];
  shelterRequests: ShelterRequest[];
  notifications: NotificationItem[];

  volunteerProfile: VolunteerProfile;
  donorProfile: DonorProfile;
  needHelpProfile: NeedHelpProfile;

  registerDonation: (itemType: 'Blankets' | 'Jackets' | 'Sleeping Bags', quantity: number, hubId: string, notes: string) => DonationRecord;
  addCollectionPoint: (input: NewHubInput) => CollectionHub;
  claimPickup: (pickupId: string) => VolunteerRoute | null;
  advanceRouteStatus: (routeId: string, nextStatus: RouteStatus, verificationPin?: string) => boolean;
  submitNeedHelpRequest: (input: NewRequestInput) => ShelterRequest;

  updateVolunteerProfile: (patch: Partial<VolunteerProfile>) => void;
  updateDonorProfile: (patch: Partial<DonorProfile>) => void;
  updateNeedHelpProfile: (patch: Partial<NeedHelpProfile>) => void;
  markAllNotificationsRead: () => void;
  reviewShelterRequest: (requestId: string, approved: boolean) => void;
  openDirections: (
    destination: string,
    origin?: string,
    destinationCoordinates?: GeoPoint,
    originCoordinates?: GeoPoint,
  ) => void;

  toasts: ToastMessage[];
  pushToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const AUTH_USER_KEY = 'blanket-run-auth-user';
const AUTH_TOKEN_KEY = AUTH_TOKEN_STORAGE_KEY;
const AUTHENTICATED_KEY = 'blanket-run-authenticated';

function isUserRole(value: unknown): value is UserRole {
  return value === 'donor' || value === 'volunteer' || value === 'need-help';
}

function readGeoPoint(value: unknown): GeoPoint | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const coordinates = value as Record<string, unknown>;
  if (
    (typeof coordinates.lat !== 'number' && typeof coordinates.lat !== 'string') ||
    (typeof coordinates.lng !== 'number' && typeof coordinates.lng !== 'string') ||
    (typeof coordinates.lat === 'string' && !coordinates.lat.trim()) ||
    (typeof coordinates.lng === 'string' && !coordinates.lng.trim())
  ) {
    return undefined;
  }
  const lat = Number(coordinates.lat);
  const lng = Number(coordinates.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) &&
      lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
    ? { lat, lng }
    : undefined;
}

function findShelterRequestForDestination(
  requests: ShelterRequest[],
  destination: string,
  city: string,
): ShelterRequest | undefined {
  const candidates = requests.filter(
    (request) =>
      request.status !== 'Delivered' &&
      request.city.toLowerCase() === city.toLowerCase(),
  );
  const normalizedDestination = destination.trim().toLowerCase();
  if (!normalizedDestination) return candidates.length === 1 ? candidates[0] : undefined;
  const exact = candidates.find((request) => {
    const name = request.requesterName.trim().toLowerCase();
    return name === normalizedDestination ||
      name.includes(normalizedDestination) ||
      normalizedDestination.includes(name);
  });
  if (exact) return exact;

  const ignoredWords = new Set(['shelter', 'center', 'centre', 'relief', 'harbor', 'hub']);
  const destinationWords = new Set(
    normalizedDestination.split(/[^a-z0-9]+/).filter((word) => word.length > 3 && !ignoredWords.has(word)),
  );
  const matches = candidates.filter((request) =>
    request.requesterName
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .some((word) => destinationWords.has(word)),
  );
  return matches.length === 1 ? matches[0] : candidates.length === 1 ? candidates[0] : undefined;
}

function loadStoredAuth(): { user: AuthenticatedUser | null; token: string | null } {
  try {
    const rawUser = localStorage.getItem(AUTH_USER_KEY);
    if (localStorage.getItem(AUTHENTICATED_KEY) !== 'true' || !rawUser) {
      return { user: null, token: null };
    }

    const parsed = JSON.parse(rawUser) as Partial<AuthenticatedUser>;
    if (!isUserRole(parsed.role) || typeof parsed.email !== 'string') {
      return { user: null, token: null };
    }

    return {
      user: {
        id: typeof parsed.id === 'string' ? parsed.id : undefined,
        name: typeof parsed.name === 'string' ? parsed.name : parsed.email,
        email: parsed.email,
        role: parsed.role,
      },
      token: localStorage.getItem(AUTH_TOKEN_KEY),
    };
  } catch {
    return { user: null, token: null };
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [storedAuth] = useState(loadStoredAuth);
  const [data, setData] = useState<PersistedData>(loadInitialData);
  const [view, setViewState] = useState<AppView>(
    storedAuth.user
      ? storedAuth.user.role === 'donor'
        ? 'donor-dashboard'
        : storedAuth.user.role === 'volunteer'
          ? 'volunteer-dashboard'
          : 'needhelp-dashboard'
      : 'home'
  );
  const [activePublicSection, setActivePublicSection] = useState<
    'home' | 'collection-points' | 'shelter-needs' | 'active-routes' | 'about'
  >('home');
  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(storedAuth.user);
  const [authToken, setAuthToken] = useState<string | null>(storedAuth.token);
  const isAuthenticated = currentUser !== null;
  const activeRole = currentUser?.role ?? null;
  const donorDonations = useMemo(() => {
    if (currentUser?.role !== 'donor') return [];
    const identifiers = new Set(
      [currentUser.id, currentUser.email]
        .filter((identifier): identifier is string => Boolean(identifier?.trim()))
        .map((identifier) => identifier.trim().toLowerCase()),
    );
    return data.donations.filter((donation) =>
      [donation.donorId, donation.donorEmail, donation.createdBy].some(
        (identifier) =>
          typeof identifier === 'string' && identifiers.has(identifier.trim().toLowerCase()),
      ),
    );
  }, [currentUser, data.donations]);
  const [authInitialTab, setAuthInitialTab] = useState<'signin' | 'signup'>('signin');
  const [authInitialRole, setAuthInitialRole] = useState<UserRole>('donor');
  const [selectedDonateHubId, setSelectedDonateHubId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isLoadingLiveData, setIsLoadingLiveData] = useState(false);
  const [isRefreshingLiveData, setIsRefreshingLiveData] = useState(false);
  const refreshErrorReported = useRef(false);
  const liveRefreshLock = useRef(false);

  const pushToast = useCallback((message: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, tone, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshLiveData = useCallback(async () => {
    if (!isAuthenticated || liveRefreshLock.current) return;
    liveRefreshLock.current = true;
    setIsRefreshingLiveData(true);
    try {
      const [bundlesResponse, sheltersResponse, notificationsResponse] = await Promise.all([
        blanketApi.getBundles(),
        blanketApi.getShelters(),
        blanketApi.getNotifications(),
      ]);
      const bundles = Array.isArray(bundlesResponse)
        ? bundlesResponse
        : (bundlesResponse as any)?.bundles ?? [];
      const shelters = Array.isArray(sheltersResponse)
        ? sheltersResponse
        : (sheltersResponse as any)?.shelters ?? [];
      const liveNotifications = Array.isArray(notificationsResponse)
        ? notificationsResponse
        : (notificationsResponse as any)?.notifications ?? [];

      setData((prev) => {
        const statusFor = (status: unknown): DonationRecord['status'] => {
          const normalized = String(status || 'AVAILABLE').toUpperCase().replace(/[_-]+/g, ' ');
          if (normalized === 'DELIVERED') return 'Delivered';
          if (normalized === 'IN TRANSIT') return 'In Transit';
          if (normalized === 'PICKED UP' || normalized === 'CLAIMED') return 'Claimed';
          if (normalized === 'READY FOR PICKUP') return 'Ready for Pickup';
          return 'Available';
        };
        const donationsById = new Map(prev.donations.map((donation) => [donation.id, donation]));

        for (const bundle of bundles as Record<string, any>[]) {
          const id = String(bundle.bundleId || '');
          if (!id) continue;
          const existing = donationsById.get(id);
          const status = statusFor(bundle.effectiveStatus || bundle.status);
          const hubName = String(bundle.collectionPoint || existing?.hubName || 'Collection Point');
          donationsById.set(id, {
            id,
            date: existing?.date || 'Today',
            itemType: bundle.itemType === 'Jackets'
              ? 'Jackets'
              : bundle.itemType === 'Sleeping Bags'
                ? 'Sleeping Bags'
                : existing?.itemType || 'Blankets',
            quantity: Number(bundle.quantity) || existing?.quantity || 0,
            hubId: String(bundle.collectionPointId || existing?.hubId || hubName),
            hubName,
            hubCoordinates:
              readGeoPoint(bundle.hubCoordinates) ??
              readGeoPoint(bundle.coordinates) ??
              existing?.hubCoordinates,
            donorId: typeof bundle.donorId === 'string' ? bundle.donorId : existing?.donorId,
            donorEmail: typeof bundle.donorEmail === 'string' ? bundle.donorEmail : existing?.donorEmail,
            createdBy: typeof bundle.createdBy === 'string' ? bundle.createdBy : existing?.createdBy,
            volunteerId: bundle.volunteerId == null ? existing?.volunteerId : String(bundle.volunteerId),
            volunteerEmail: typeof bundle.volunteerEmail === 'string'
              ? bundle.volunteerEmail.trim().toLowerCase()
              : existing?.volunteerEmail,
            claimedBy: typeof bundle.claimedBy === 'string' ? bundle.claimedBy : existing?.claimedBy,
            claimedAt: typeof bundle.claimedAt === 'string' ? bundle.claimedAt : existing?.claimedAt,
            shelterRequestId: typeof bundle.shelterRequestId === 'string'
              ? bundle.shelterRequestId
              : existing?.shelterRequestId,
            routeStatus: String(bundle.effectiveStatus || bundle.status || existing?.routeStatus || '')
              .toUpperCase()
              .replace(/[_-]+/g, ' '),
            pickupPin:
              readPin(bundle.pickupPin, bundle.pin, bundle.PIN, bundle.pickupPIN) ??
              existing?.pickupPin ??
              generatePin(),
            deliveryPin:
              readPin(bundle.deliveryPin, bundle.deliveryPIN, bundle.pin, bundle.PIN) ??
              existing?.deliveryPin,
            city: String(bundle.city || existing?.city || 'Rajahmundry'),
            destination: String(bundle.destinationShelter || bundle.destination || existing?.destination || 'Hope Harbor Shelter'),
            destinationCoordinates:
              readGeoPoint(bundle.destinationCoordinates) ?? existing?.destinationCoordinates,
            status,
            notes: typeof bundle.notes === 'string' ? bundle.notes : existing?.notes,
            eta: status === 'Available' ? 'Awaiting Volunteer Claim' : status,
            timeline: existing?.timeline ?? [
              { timestamp: 'Just now', label: 'Registered by Donor', completed: true },
              { timestamp: 'Pending', label: `Drop-off at ${hubName}`, completed: status !== 'Available' },
              { timestamp: 'Pending', label: 'Volunteer Pickup Claim', completed: status === 'Claimed' || status === 'In Transit' || status === 'Delivered' },
              { timestamp: 'Pending', label: 'Delivery to Shelter', completed: status === 'Delivered' },
            ],
          });
        }

        const donations = Array.from(donationsById.values());
        const volunteerRoutes = mergeClaimedVolunteerRoutes(
          prev.volunteerRoutes,
          bundles as Record<string, any>[],
          donations,
        );
        const sheltersById = new Map(prev.shelterRequests.map((request) => [request.id, request]));
        for (const shelter of shelters as Record<string, any>[]) {
          const id = String(shelter.shelterId || '');
          if (!id) continue;
          const existing = sheltersById.get(id);
          const priority: PriorityLevel = ['URGENT', 'CRITICAL'].includes(String(shelter.priority).toUpperCase())
            ? 'CRITICAL'
            : String(shelter.priority).toUpperCase() === 'HIGH'
              ? 'HIGH'
              : existing?.priority || 'NORMAL';
          sheltersById.set(id, {
            id,
            requesterName: String(shelter.name || existing?.requesterName || 'Shelter'),
            requesterId: typeof shelter.requesterId === 'string' ? shelter.requesterId : existing?.requesterId,
            requesterEmail: typeof shelter.requesterEmail === 'string'
              ? shelter.requesterEmail.trim().toLowerCase()
              : existing?.requesterEmail,
            createdBy: typeof shelter.createdBy === 'string'
              ? shelter.createdBy
              : typeof shelter.requestedBy === 'string'
                ? shelter.requestedBy
                : existing?.createdBy,
            accountType: existing?.accountType || 'Shelter / Organisation',
            city: String(shelter.city || existing?.city || 'Rajahmundry'),
            area: String(shelter.area || existing?.area || shelter.name || 'Shelter'),
            coordinates: readGeoPoint(shelter.coordinates) ?? readGeoPoint(shelter) ?? existing?.coordinates,
            blanketsNeeded: Number(shelter.neededBlankets) || existing?.blanketsNeeded || 0,
            blanketsDelivered: existing?.blanketsDelivered || 0,
            jacketsNeeded: Number(shelter.neededJackets) || existing?.jacketsNeeded || 0,
            jacketsDelivered: existing?.jacketsDelivered || 0,
            deliveryPin:
              readPin(shelter.deliveryPin, shelter.deliveryPIN, shelter.pin, shelter.PIN) ??
              existing?.deliveryPin ??
              generatePin(),
            peopleCount: Number(shelter.peopleCount) || existing?.peopleCount || 0,
            priority,
            status: shelter.status ? shelterRequestStatus(shelter.status) : existing?.status || 'Pending',
            submittedDate: typeof shelter.createdAt === 'string'
              ? new Date(shelter.createdAt).toLocaleDateString()
              : existing?.submittedDate || 'Today',
            summary: String(shelter.summary || existing?.summary || 'Winter items requested'),
            notes: typeof shelter.notes === 'string' ? shelter.notes : existing?.notes,
            assignedVolunteer: typeof shelter.assignedVolunteer === 'string'
              ? shelter.assignedVolunteer
              : existing?.assignedVolunteer,
            assignedVehicle: typeof shelter.assignedVehicle === 'string'
              ? shelter.assignedVehicle
              : existing?.assignedVehicle,
            eta: typeof shelter.eta === 'string' ? shelter.eta : existing?.eta,
            isMine: existing?.isMine ?? false,
            timeline: existing?.timeline ?? [
              { label: 'Request submitted', detail: 'Submitted to Blanket Run', state: 'done' },
              { label: 'Volunteer review', detail: 'Awaiting a volunteer', state: 'active' },
              { label: 'Dispatch', detail: 'No dispatch scheduled', state: 'pending' },
              { label: 'Delivery', detail: 'Awaiting delivery', state: 'pending' },
            ],
          });
        }

        const shelterRequests = Array.from(sheltersById.values());
        const claimedBundleIds = new Set(
          volunteerRoutes.filter((route) => route.status !== 'Delivered').map((route) => route.bundleId),
        );
        const pickupsByBundle = new Map(
          prev.pickups.filter((pickup) => !claimedBundleIds.has(pickup.bundleId))
            .map((pickup) => [pickup.bundleId, pickup])
        );
        for (const donation of donations) {
          if (donation.status !== 'Available' || claimedBundleIds.has(donation.id)) continue;
          const existingPickup = pickupsByBundle.get(donation.id);
          if (existingPickup) {
            pickupsByBundle.set(donation.id, {
              ...existingPickup,
              pickupPin: donation.pickupPin ?? existingPickup.pickupPin,
              deliveryPin: donation.deliveryPin ?? existingPickup.deliveryPin,
            });
          } else {
            pickupsByBundle.set(donation.id, {
              id: `pk-${donation.id}`,
              bundleId: donation.id,
              title: `${donation.quantity} ${donation.itemType}`,
              itemType: donation.itemType,
              quantity: donation.quantity,
              hubName: donation.hubName,
              hubCity: donation.city,
              hubCoordinates: donation.hubCoordinates,
              destinationShelter: donation.destination,
              destinationCity: donation.city,
              destinationCoordinates: donation.destinationCoordinates,
              pickupPin: donation.pickupPin,
              deliveryPin: donation.deliveryPin,
              estWeightKg: Math.max(2, Math.round(donation.quantity * 1.2)),
              etaMins: 15,
              priority: donation.quantity >= 10 ? 'CRITICAL' : 'HIGH',
            });
          }
        }

        const notificationsById = new Map(prev.notifications.map((notification) => [notification.id, notification]));
        (liveNotifications as Record<string, any>[]).forEach((notification, index) => {
          const roleValue = String(notification.role || 'need-help');
          const role: UserRole =
            roleValue === 'donor' || roleValue === 'volunteer' || roleValue === 'need-help'
              ? roleValue
              : 'need-help';
          const id = String(notification.notificationId || notification.id || `n-api-${index}`);
          notificationsById.set(id, {
            id,
            role,
            title: String(notification.title || notification.message || 'Workspace update'),
            time: String(notification.time || 'Just now'),
            read: Boolean(notification.read),
          });
        });

        return {
          ...prev,
          donations,
          volunteerRoutes,
          shelterRequests,
          pickups: Array.from(pickupsByBundle.values()).filter((pickup) =>
            donations.find((donation) => donation.id === pickup.bundleId)?.status === 'Available' &&
            !claimedBundleIds.has(pickup.bundleId)
          ),
          notifications: Array.from(notificationsById.values()),
        };
      });
      refreshErrorReported.current = false;
    } catch (error) {
      if (!refreshErrorReported.current) {
        pushToast(
          error instanceof Error ? `Live refresh failed: ${error.message}` : 'Live refresh failed. Please try again.',
          'error',
        );
        refreshErrorReported.current = true;
      }
    } finally {
      liveRefreshLock.current = false;
      setIsRefreshingLiveData(false);
    }
  }, [isAuthenticated, pushToast]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
  }, [data]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    setIsLoadingLiveData(true);

    Promise.all([
      blanketApi.getBundles(),
      blanketApi.getShelters(),
      blanketApi.getCollectionPoints(),
      blanketApi.getNotifications(),
    ])
      .then(([bundlesResponse, sheltersResponse, collectionPointsResponse, notificationsResponse]) => {
        if (cancelled) return;
        refreshErrorReported.current = false;

        setData((prev) => {
          const bundles = Array.isArray(bundlesResponse)
            ? bundlesResponse
            : (bundlesResponse as any)?.bundles ?? [];
          const shelters = Array.isArray(sheltersResponse)
            ? sheltersResponse
            : (sheltersResponse as any)?.shelters ?? [];
          const liveCollectionPoints = Array.isArray(collectionPointsResponse)
            ? collectionPointsResponse
            : (collectionPointsResponse as any)?.collectionPoints ?? [];
          const liveNotifications = Array.isArray(notificationsResponse)
            ? notificationsResponse
            : (notificationsResponse as any)?.notifications ?? [];

          const apiDonations: DonationRecord[] = (bundles as Record<string, any>[]).map((bundle): DonationRecord => {
            const itemType = (bundle.itemType === 'Jackets'
              ? 'Jackets'
              : bundle.itemType === 'Sleeping Bags'
                ? 'Sleeping Bags'
                : 'Blankets') as DonationRecord['itemType'];
            const quantity = Number(bundle.quantity) || 0;
            const bundleId = String(bundle.bundleId);
            const existingDonation = prev.donations.find((donation) => donation.id === bundleId);
            const hubName = String(bundle.collectionPoint || 'Collection Point');
            const status = String(bundle.status || 'AVAILABLE').toUpperCase().replace(/[_-]+/g, ' ');
            const effectiveStatus = String(bundle.effectiveStatus || status).toUpperCase().replace(/[_-]+/g, ' ');
            const donationStatus: DonationRecord['status'] =
              effectiveStatus === 'DELIVERED'
                ? 'Delivered'
                : effectiveStatus === 'IN TRANSIT'
                  ? 'In Transit'
                  : effectiveStatus === 'PICKED UP'
                    ? 'Claimed'
                    : effectiveStatus === 'CLAIMED'
                      ? 'Claimed'
                      : 'Available';

            return {
              id: bundleId,
              date: 'Dec 19, 2026',
              itemType,
              quantity,
              hubId: hubName,
              hubName,
              hubCoordinates:
                readGeoPoint(bundle.hubCoordinates) ??
                readGeoPoint(bundle.coordinates) ??
                existingDonation?.hubCoordinates,
              destinationCoordinates:
                readGeoPoint(bundle.destinationCoordinates) ?? existingDonation?.destinationCoordinates,
              pickupPin:
                readPin(bundle.pickupPin, bundle.pin, bundle.PIN, bundle.pickupPIN) ??
                existingDonation?.pickupPin ??
                generatePin(),
              deliveryPin:
                readPin(bundle.deliveryPin, bundle.deliveryPIN, bundle.pin, bundle.PIN) ??
                existingDonation?.deliveryPin,
              volunteerId: bundle.volunteerId == null
                ? existingDonation?.volunteerId
                : String(bundle.volunteerId),
              volunteerEmail: typeof bundle.volunteerEmail === 'string'
                ? bundle.volunteerEmail.trim().toLowerCase()
                : existingDonation?.volunteerEmail,
              claimedBy: typeof bundle.claimedBy === 'string'
                ? bundle.claimedBy
                : existingDonation?.claimedBy,
              claimedAt: typeof bundle.claimedAt === 'string'
                ? bundle.claimedAt
                : existingDonation?.claimedAt,
              city: String(bundle.city || existingDonation?.city || 'Rajahmundry'),
              destination: String(bundle.destinationShelter || bundle.destination || existingDonation?.destination || 'Hope Harbor Shelter'),
              status: donationStatus,
              notes: bundle.notes,
              eta: donationStatus === 'Available' ? 'Awaiting Volunteer Claim' : donationStatus,
              timeline: [
                { timestamp: 'Just now', label: 'Registered by Donor', completed: true },
                { timestamp: donationStatus === 'Available' ? 'Pending' : 'Just now', label: `Drop-off at ${hubName}`, completed: donationStatus !== 'Available' },
                { timestamp: donationStatus === 'Available' ? 'Pending' : 'Just now', label: 'Volunteer Pickup Claim', completed: donationStatus === 'Claimed' || donationStatus === 'In Transit' || donationStatus === 'Delivered' },
                { timestamp: donationStatus === 'Delivered' ? 'Just now' : 'Pending', label: 'Delivery to Shelter', completed: donationStatus === 'Delivered' },
              ],
            };
          });

          const apiPickups: AvailablePickup[] = apiDonations
            .filter((donation: DonationRecord) => donation.status === 'Available')
            .map((donation): AvailablePickup => ({
              id: `pk-${donation.id}`,
              bundleId: donation.id,
              title: `${donation.quantity} ${donation.itemType}`,
              itemType: donation.itemType,
              quantity: donation.quantity,
              hubName: donation.hubName,
              hubCity: donation.city,
              hubCoordinates: donation.hubCoordinates,
              destinationShelter: donation.destination,
              destinationCity: donation.city,
              destinationCoordinates: donation.destinationCoordinates,
              pickupPin: donation.pickupPin,
              deliveryPin: donation.deliveryPin,
              estWeightKg: Math.max(2, Math.round(donation.quantity * 1.2)),
              etaMins: 15,
              priority: donation.quantity >= 10 ? 'CRITICAL' : 'HIGH',
            }));

          const apiShelterRequests = shelters.map((request: Record<string, any>): ShelterRequest => {
            const priority: PriorityLevel =
              String(request.priority).toUpperCase() === 'URGENT' || String(request.priority).toUpperCase() === 'CRITICAL'
                ? 'CRITICAL'
                : String(request.priority).toUpperCase() === 'HIGH'
                  ? 'HIGH'
                  : 'NORMAL';
            const name = String(request.name || 'Shelter');
            const blanketsNeeded = Number(request.neededBlankets) || 0;
            const jacketsNeeded = Number(request.neededJackets) || 0;
            const existing = prev.shelterRequests.find((entry) => entry.id === String(request.shelterId));
            const createdAt = typeof request.createdAt === 'string' ? new Date(request.createdAt) : undefined;
            const deliveredBlankets = Number(request.fulfilledBlankets ?? request.blanketsDelivered) || 0;
            const deliveredJackets = Number(request.fulfilledJackets ?? request.jacketsDelivered) || 0;

            return {
              id: String(request.shelterId),
              requesterId: typeof request.requesterId === 'string' ? request.requesterId : undefined,
              requesterEmail: typeof request.requesterEmail === 'string'
                ? request.requesterEmail.trim().toLowerCase()
                : undefined,
              createdBy: typeof request.createdBy === 'string'
                ? request.createdBy
                : typeof request.requestedBy === 'string'
                  ? request.requestedBy.trim().toLowerCase()
                  : undefined,
              requesterName: name,
              accountType: String(request.requestType).toUpperCase() === 'INDIVIDUAL'
                ? 'Individual / Family'
                : 'Shelter / Organisation',
              city: String(request.city || existing?.city || ''),
              area: String(request.area || request.address || existing?.area || name),
              coordinates: readGeoPoint(request.coordinates) ?? readGeoPoint(request) ?? existing?.coordinates,
              blanketsNeeded,
              blanketsDelivered: deliveredBlankets,
              jacketsNeeded,
              jacketsDelivered: deliveredJackets,
              deliveryPin:
                readPin(request.handoverPin, request.deliveryPin, request.deliveryPIN, request.pin, request.PIN) ??
                existing?.deliveryPin ??
                generatePin(),
              peopleCount: Number(request.peopleCount) || blanketsNeeded + jacketsNeeded,
              priority,
              status: request.status ? shelterRequestStatus(request.status) : existing?.status || 'Pending',
              submittedDate: createdAt && Number.isFinite(createdAt.getTime())
                ? createdAt.toLocaleDateString()
                : existing?.submittedDate || 'Today',
              summary: typeof request.notes === 'string' && request.notes.trim()
                ? request.notes
                : `${blanketsNeeded} blankets and ${jacketsNeeded} jackets requested`,
              notes: request.notes,
              assignedVolunteer: typeof request.assignedVolunteer === 'string'
                ? request.assignedVolunteer
                : existing?.assignedVolunteer,
              assignedVehicle: typeof request.assignedVehicle === 'string'
                ? request.assignedVehicle
                : existing?.assignedVehicle,
              eta: typeof request.eta === 'string' ? request.eta : existing?.eta,
              isMine: false,
              timeline: [
                { label: 'Request submitted', detail: 'Submitted to Blanket Run', state: 'done' },
                { label: 'Volunteer review', detail: 'Awaiting a volunteer', state: 'active' },
                { label: 'Dispatch', detail: 'No dispatch scheduled', state: 'pending' },
                { label: 'Delivery', detail: 'Awaiting delivery', state: 'pending' },
              ],
            };
          });

          const donationsById = new Map([...prev.donations, ...apiDonations].map((item) => [item.id, item]));
          const apiBundleIds = new Set(apiDonations.map((donation) => donation.id));
          const pickupsById = new Map([
            ...prev.pickups.filter((pickup) => !apiBundleIds.has(pickup.bundleId)),
            ...apiPickups,
          ].map((item) => [item.bundleId, item]));
          const shelterRequestsById = new Map(
            prev.shelterRequests.map((item) => [item.id, item] as const),
          );
          for (const apiRequest of apiShelterRequests) {
            const existing = shelterRequestsById.get(apiRequest.id);
            shelterRequestsById.set(
              apiRequest.id,
              existing
                ? { ...existing, ...apiRequest, deliveryPin: apiRequest.deliveryPin ?? existing.deliveryPin }
                : apiRequest,
            );
          }

          const apiHubs: CollectionHub[] = liveCollectionPoints.map((point: Record<string, any>, index: number) => {
            const name = String(point.name || point.collectionPointName || `Collection Point ${index + 1}`);
            const city = String(point.city || 'Rajahmundry');
            const address = String(point.address || `${name}, ${city}`);
            const id = String(point.collectionPointId || point.id || `hub-api-${index + 1}`);
            const existingHub = prev.hubs.find((hub) => hub.id === id);
            return {
              id,
              name,
              city,
              state: String(point.state || existingHub?.state || 'Andhra Pradesh'),
              area: point.area || point.locality
                ? String(point.area || point.locality)
                : existingHub?.area,
              pinCode: String(
                point.pinCode ||
                point.pin_code ||
                point.pincode ||
                point.postalCode ||
                point.zipCode ||
                existingHub?.pinCode ||
                '',
              ),
              address,
              coordinates:
                readGeoPoint(point.coordinates) ??
                readGeoPoint(point) ??
                existingHub?.coordinates,
              hours: String(point.hours || '8:00 AM – 8:00 PM'),
              phone: String(point.phone || ''),
              blankets: Number(point.blankets) || 0,
              jackets: Number(point.jackets) || 0,
              sleepingBags: Number(point.sleepingBags) || 0,
              distanceKm: Number(point.distanceKm) || 1.5,
              status: point.status === 'Closed'
                ? 'Closed'
                : point.status === 'Closing Soon'
                  ? 'Closing Soon'
                  : 'Open Now',
              acceptedItems: Array.isArray(point.acceptedItems) ? point.acceptedItems : ['Blankets'],
              notes: point.notes,
              mapX: Number(point.mapX) || 25 + ((index * 17) % 55),
              mapY: Number(point.mapY) || 25 + ((index * 13) % 55),
            };
          });

          const apiNotifications: NotificationItem[] = liveNotifications.map((notification: Record<string, any>, index: number) => {
            const roleValue = String(notification.role || 'need-help');
            const role: UserRole =
              roleValue === 'donor' || roleValue === 'volunteer' || roleValue === 'need-help'
                ? roleValue
                : 'need-help';
            return {
              id: String(notification.notificationId || notification.id || `n-api-${index}`),
              role,
              title: String(notification.title || notification.message || 'Workspace update'),
              time: String(notification.time || 'Just now'),
              read: Boolean(notification.read),
            };
          });

          const hubsById = new Map([...prev.hubs, ...apiHubs].map((item) => [item.id, item]));
          const notificationsById = new Map([...prev.notifications, ...apiNotifications].map((item) => [item.id, item]));

          return {
            ...prev,
            hubs: Array.from(hubsById.values()),
            donations: Array.from(donationsById.values()),
            pickups: Array.from(pickupsById.values()),
            volunteerRoutes: mergeClaimedVolunteerRoutes(
              prev.volunteerRoutes,
              bundles as Record<string, any>[],
              apiDonations,
            ),
            shelterRequests: Array.from(shelterRequestsById.values()),
            notifications: Array.from(notificationsById.values()),
          };
        });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        refreshErrorReported.current = true;
        pushToast(
          error instanceof Error ? `Could not load live data: ${error.message}` : 'Could not load live data.',
          'error',
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoadingLiveData(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, pushToast]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const syncTimer = window.setInterval(() => {
      void refreshLiveData();
    }, 20000);
    return () => window.clearInterval(syncTimer);
  }, [isAuthenticated, refreshLiveData]);

  const setView = useCallback((next: AppView) => {
    setViewState(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const scrollToPublicSection = useCallback(
    (section: 'home' | 'collection-points' | 'shelter-needs' | 'active-routes' | 'about') => {
      setActivePublicSection(section);
      const scrollNow = () => {
        if (section === 'home') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        const el = document.getElementById(section);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };
      if (view !== 'home') {
        setViewState('home');
        window.setTimeout(scrollNow, 60);
      } else {
        scrollNow();
      }
    },
    [view]
  );

  const openDirections = useCallback((
    destination: string,
    origin?: string,
    destinationCoordinates?: GeoPoint,
    originCoordinates?: GeoPoint,
  ) => {
    const validDestination = destinationCoordinates ? readGeoPoint(destinationCoordinates) : undefined;
    const validOrigin = originCoordinates ? readGeoPoint(originCoordinates) : undefined;
    const destinationValue = validDestination
      ? `${validDestination.lat},${validDestination.lng}`
      : encodeURIComponent(destination);
    const originValue = validOrigin
      ? `${validOrigin.lat},${validOrigin.lng}`
      : origin
        ? encodeURIComponent(origin)
        : undefined;
    const url = originValue
      ? `https://www.google.com/maps/dir/?api=1&origin=${originValue}&destination=${destinationValue}&travelmode=driving`
      : `https://www.google.com/maps/dir/?api=1&destination=${destinationValue}&travelmode=driving`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }, []);

  const openAuth = useCallback((tab: 'signin' | 'signup' = 'signin', role: UserRole = 'donor') => {
    setAuthInitialTab(tab);
    setAuthInitialRole(role);
    setView('auth');
  }, [setView]);

  const roleDashboardView = (role: UserRole): AppView => {
    if (role === 'donor') return 'donor-dashboard';
    if (role === 'volunteer') return 'volunteer-dashboard';
    return 'needhelp-dashboard';
  };

  const login = useCallback(async (email: string, password: string, role: UserRole) => {
    const response = await blanketApi.login({ email: email.trim(), password, role }) as AuthResponse;
    if (!response || response.success === false || response.authenticated === false || response.error) {
      throw new Error(response?.error || response?.message || 'Email or password is incorrect.');
    }

    const responseUser = response.user ?? response.currentUser ?? response.profile ?? response;
    const responseRole = responseUser.role;
    if (isUserRole(responseRole) && responseRole !== role) {
      throw new Error('The account role does not match the selected role.');
    }

    const returnedEmail = typeof responseUser.email === 'string' ? responseUser.email : email.trim();
    const user: AuthenticatedUser = {
      id: typeof responseUser.id === 'string'
        ? responseUser.id
        : typeof responseUser.userId === 'string'
          ? responseUser.userId
          : undefined,
      name: typeof responseUser.fullName === 'string'
        ? responseUser.fullName
        : typeof responseUser.name === 'string'
          ? responseUser.name
          : returnedEmail,
      email: returnedEmail,
      role,
    };
    const tokenValue = response.authToken ?? response.token ?? response.accessToken ?? response.access_token;
    const token = typeof tokenValue === 'string' && tokenValue.length > 0 ? tokenValue : null;

    try {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
      if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
      else localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.setItem(AUTHENTICATED_KEY, 'true');
    } catch (error) {
      localStorage.removeItem(AUTH_USER_KEY);
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(AUTHENTICATED_KEY);
      throw new Error('Login succeeded, but this browser could not save your session. Check browser storage settings.');
    }

    setCurrentUser(user);
    setAuthToken(token);
    setData((prev) => {
      if (role === 'donor') return { ...prev, donorProfile: { ...prev.donorProfile, email: returnedEmail, fullName: user.name } };
      if (role === 'volunteer') return { ...prev, volunteerProfile: { ...prev.volunteerProfile, email: returnedEmail, fullName: user.name } };
      return { ...prev, needHelpProfile: { ...prev.needHelpProfile, email: returnedEmail, fullName: user.name } };
    });
    setAuthInitialRole(role);
    setView(roleDashboardView(role));
    pushToast(`Signed in to your ${role === 'need-help' ? 'Need Help' : role.charAt(0).toUpperCase() + role.slice(1)} workspace.`);
  }, [pushToast, setView]);

  const signup = useCallback(async (payload: SignupPayload) => {
    const response = await blanketApi.signup(payload) as AuthResponse;
    if (!response || response.success === false || response.error) {
      throw new Error(response?.error || response?.message || 'Could not create your account.');
    }

    setData((prev) => {
      if (payload.role === 'donor') {
        return {
          ...prev,
          donorProfile: {
            ...prev.donorProfile,
            fullName: payload.fullName || prev.donorProfile.fullName,
            email: payload.email || prev.donorProfile.email,
            phone: payload.phone || prev.donorProfile.phone,
            fullAddress: payload.address || prev.donorProfile.fullAddress,
            locationCoordinates: payload.coordinates ?? prev.donorProfile.locationCoordinates,
          },
        };
      }
      if (payload.role === 'volunteer') {
        return {
          ...prev,
          volunteerProfile: {
            ...prev.volunteerProfile,
            fullName: payload.fullName || prev.volunteerProfile.fullName,
            email: payload.email || prev.volunteerProfile.email,
            phone: payload.phone || prev.volunteerProfile.phone,
            area: payload.address || prev.volunteerProfile.area,
            serviceLocation: payload.address || prev.volunteerProfile.serviceLocation,
            serviceLocationCoordinates: payload.coordinates ?? prev.volunteerProfile.serviceLocationCoordinates,
            availabilityType: payload.availabilityType ?? prev.volunteerProfile.availabilityType,
            availableDays: payload.availableDays ?? prev.volunteerProfile.availableDays,
            availableDates: payload.availableDates ?? prev.volunteerProfile.availableDates,
          },
        };
      }
      return {
        ...prev,
        needHelpProfile: {
          ...prev.needHelpProfile,
          fullName: payload.fullName || prev.needHelpProfile.fullName,
          email: payload.email || prev.needHelpProfile.email,
          phone: payload.phone || prev.needHelpProfile.phone,
          city: payload.city || prev.needHelpProfile.city,
          fullAddress: payload.address || prev.needHelpProfile.fullAddress,
          locationCoordinates: payload.coordinates ?? prev.needHelpProfile.locationCoordinates,
          accountType: payload.needHelpSubType ?? 'Shelter / Organisation',
          organisationName: payload.organisationName,
        },
      };
    });
    setAuthInitialTab('signin');
    setAuthInitialRole(payload.role);
    setView('auth');
    pushToast('Account created. Sign in with your new credentials.', 'success');
  }, [pushToast, setView]);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTHENTICATED_KEY);
    setCurrentUser(null);
    setAuthToken(null);
    setAuthInitialTab('signin');
    setAuthInitialRole('donor');
    setView('auth');
    pushToast('You have been signed out.', 'info');
  }, [pushToast, setView]);

  const deleteAccount = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setData({
      hubs: INITIAL_HUBS,
      donations: INITIAL_DONATIONS,
      pickups: INITIAL_PICKUPS,
      volunteerRoutes: INITIAL_VOLUNTEER_ROUTES,
      shelterRequests: INITIAL_SHELTER_REQUESTS,
      volunteerProfile: INITIAL_VOLUNTEER_PROFILE,
      donorProfile: INITIAL_DONOR_PROFILE,
      needHelpProfile: INITIAL_NEEDHELP_PROFILE,
      notifications: INITIAL_NOTIFICATIONS,
    });
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTHENTICATED_KEY);
    setCurrentUser(null);
    setAuthToken(null);
    setView('auth');
    pushToast('Account data removed and workspace reset.', 'info');
  }, [pushToast, setView]);

  const registerDonation = useCallback(
    (itemType: 'Blankets' | 'Jackets' | 'Sleeping Bags', quantity: number, hubId: string, notes: string) => {
      const hub = data.hubs.find((h) => h.id === hubId) ?? data.hubs[0];
      const nextNum = 106 + data.donations.length;
      const nowLabel = 'Dec 19, 2026';
      const pickupPin = generatePin();
      const donorEmail = currentUser?.email.trim().toLowerCase() ?? '';
      const donorId = currentUser?.id?.trim() || donorEmail;
      const newDonation: DonationRecord = {
        id: `B-${nextNum}`,
        donorId,
        donorEmail,
        createdBy: donorId,
        date: nowLabel,
        itemType,
        quantity,
        hubId: hub.id,
        hubName: hub.name,
        hubCoordinates: hub.coordinates,
        pickupPin,
        city: hub.city,
        destination: 'Hope Harbor Shelter',
        status: 'Available',
        notes,
        eta: 'Awaiting Volunteer Claim',
        timeline: [
          { timestamp: 'Dec 19, Just now', label: 'Registered by Donor', completed: true },
          { timestamp: 'Pending', label: `Drop-off at ${hub.name}`, completed: false },
          { timestamp: 'Pending', label: 'Volunteer Pickup Claim', completed: false },
          { timestamp: 'Pending', label: 'Delivery to Shelter', completed: false },
        ],
      };

      const newPickup: AvailablePickup = {
        id: `pk-${Date.now()}`,
        bundleId: newDonation.id,
        title: `${quantity} ${itemType}`,
        itemType,
        quantity,
        hubName: hub.name,
        hubCity: hub.city,
        hubCoordinates: hub.coordinates,
        pickupPin,
        destinationShelter: 'Hope Harbor Shelter',
        destinationCity: hub.city,
        destinationCoordinates: undefined,
        estWeightKg: Math.max(2, Math.round(quantity * 1.2)),
        etaMins: 15,
        priority: quantity >= 10 ? 'CRITICAL' : 'HIGH',
      };

      setData((prev) => ({
        ...prev,
        donations: [newDonation, ...prev.donations],
        pickups: [newPickup, ...prev.pickups],
        hubs: prev.hubs.map((h) =>
          h.id === hub.id
            ? {
                ...h,
                blankets: itemType === 'Blankets' ? h.blankets + quantity : h.blankets,
                jackets: itemType === 'Jackets' ? h.jackets + quantity : h.jackets,
                sleepingBags: itemType === 'Sleeping Bags' ? h.sleepingBags + quantity : h.sleepingBags,
              }
            : h
        ),
        notifications: [
          {
            id: `n-${Date.now()}`,
            role: 'donor',
            title: `Donation ${newDonation.id} (${quantity} ${itemType}) registered at ${hub.name}.`,
            time: 'Just now',
            read: false,
          },
          {
            id: `n-volunteer-${Date.now()}`,
            role: 'volunteer',
            title: `New nearby pickup: ${quantity} ${itemType} at ${hub.name}.`,
            time: 'Just now',
            read: false,
          },
          ...prev.notifications,
        ],
      }));

      void blanketApi.createBundle({
        bundleId: newDonation.id,
        collectionPoint: hub.name,
        itemType,
        quantity,
        status: 'AVAILABLE',
        donorId,
        donorEmail,
        createdBy: donorId,
        donorName: currentUser?.name ?? data.donorProfile.fullName,
        notes,
        pin: pickupPin,
        pickupPin,
        hubCoordinates: newDonation.hubCoordinates,
        destinationCoordinates: newDonation.destinationCoordinates,
      }).then((response) => {
        const serverPickupPin = responsePin(response, 'pickupPin', 'pickupPIN', 'pin', 'PIN');
        const serverDeliveryPin = responsePin(response, 'deliveryPin', 'deliveryPIN', 'pin', 'PIN');
        if (!serverPickupPin && !serverDeliveryPin) return;
        setData((prev) => ({
          ...prev,
          donations: prev.donations.map((donation) =>
            donation.id === newDonation.id
              ? {
                  ...donation,
                  pickupPin: serverPickupPin ?? donation.pickupPin,
                  deliveryPin: serverDeliveryPin ?? donation.deliveryPin,
                }
              : donation
          ),
          pickups: prev.pickups.map((pickup) =>
            pickup.bundleId === newDonation.id
              ? {
                  ...pickup,
                  pickupPin: serverPickupPin ?? pickup.pickupPin,
                  deliveryPin: serverDeliveryPin ?? pickup.deliveryPin,
                }
              : pickup
          ),
        }));
      }).catch((error: unknown) => {
        pushToast(
          error instanceof Error ? `Donation saved locally, but could not sync: ${error.message}` : 'Donation saved locally, but could not sync to the server.',
          'error',
        );
      });

      pushToast(`Donation ${newDonation.id} registered at ${hub.name}.`);
      return newDonation;
    },
    [currentUser, data.donations.length, data.donorProfile.fullName, data.hubs, pushToast]
  );

  const addCollectionPoint = useCallback(
    (input: NewHubInput) => {
      const newHub: CollectionHub = {
        id: `hub-${Date.now()}`,
        name: input.name,
        city: input.city,
        state: input.state || 'Andhra Pradesh',
        address: input.city && !input.address.toLowerCase().includes(input.city.toLowerCase())
          ? `${input.address}, ${input.city}`
          : input.address,
        coordinates: input.coordinates,
        hours: input.hours,
        phone: input.phone,
        blankets: 0,
        jackets: 0,
        sleepingBags: 0,
        distanceKm: Number((1.2 + Math.random() * 2.4).toFixed(1)),
        status: 'Open Now',
        acceptedItems: input.acceptedItems.length ? input.acceptedItems : ['Blankets'],
        notes: input.notes,
        mapX: 22 + Math.floor(Math.random() * 56),
        mapY: 22 + Math.floor(Math.random() * 54),
      };

      setData((prev) => ({
        ...prev,
        hubs: [newHub, ...prev.hubs],
        notifications: [
          {
            id: `n-${Date.now()}`,
            role: 'donor',
            title: `New collection point "${newHub.name}" added in ${newHub.city}.`,
            time: 'Just now',
            read: false,
          },
          ...prev.notifications,
        ],
      }));

      void blanketApi.addCollectionPoint({
        collectionPointId: newHub.id,
        name: newHub.name,
        address: newHub.address,
        city: newHub.city,
        state: newHub.state,
        hours: newHub.hours,
        phone: newHub.phone,
        acceptedItems: newHub.acceptedItems,
        notes: newHub.notes,
        coordinates: newHub.coordinates,
      }).catch((error: unknown) => {
        pushToast(
          error instanceof Error ? `Collection point saved locally, but could not sync: ${error.message}` : 'Collection point saved locally, but could not sync to the server.',
          'error',
        );
      });

      pushToast(`Collection point "${newHub.name}" added.`);
      return newHub;
    },
    [pushToast]
  );

  const claimPickup = useCallback(
    (pickupId: string) => {
      const target = data.pickups.find((p) => p.id === pickupId);
      if (!target) return null;

      const routeId = `R-${107 + data.volunteerRoutes.length}`;
      const donation = data.donations.find((item) => item.id === target.bundleId);
      const matchingRequest = findShelterRequestForDestination(
        data.shelterRequests,
        target.destinationShelter,
        target.destinationCity,
      );
      const pickupPin =
        readPin(target.pickupPin, donation?.pickupPin) ??
        generatePin();
      const deliveryPin =
        readPin(matchingRequest?.deliveryPin, target.deliveryPin, donation?.deliveryPin) ??
        generatePin();
      const volunteerId = String(currentUser?.id || data.volunteerProfile.id).trim();
      const volunteerEmail = String(currentUser?.email || data.volunteerProfile.email).trim().toLowerCase();
      const newRoute: VolunteerRoute = {
        id: routeId,
        bundleId: target.bundleId,
        volunteerId,
        volunteerEmail,
        claimedBy: volunteerEmail,
        itemsSummary: `${target.quantity} ${target.itemType}`,
        itemCount: target.quantity,
        itemType: target.itemType,
        hubName: target.hubName,
        hubCity: target.hubCity,
        hubCoordinates: target.hubCoordinates,
        destinationShelter: target.destinationShelter,
        destinationCity: target.destinationCity,
        shelterRequestId: matchingRequest?.id,
        destinationCoordinates: target.destinationCoordinates,
        priority: target.priority,
        status: 'Claimed',
        claimedAt: new Date().toISOString(),
        pickupPin,
        deliveryPin,
        pinCode: deliveryPin,
        stepIndex: 1,
      };

      setData((prev) => ({
        ...prev,
        pickups: prev.pickups.filter((p) => p.id !== pickupId),
        volunteerRoutes: [newRoute, ...prev.volunteerRoutes],
        donations: prev.donations.map((d) =>
          d.id === target.bundleId
            ? {
                ...d,
                status: 'Claimed',
              shelterRequestId: matchingRequest?.id,
                pickupPin: d.pickupPin ?? pickupPin,
                deliveryPin: d.deliveryPin ?? deliveryPin,
              }
            : d
        ),
        shelterRequests: matchingRequest
          ? prev.shelterRequests.map((request) =>
              request.id === matchingRequest.id
                ? {
                    ...request,
                    status: 'Pickup Scheduled',
                    assignedVolunteer: data.volunteerProfile.fullName || 'Volunteer',
                  }
                : request
            )
          : prev.shelterRequests,
        notifications: [
          {
            id: `n-${Date.now()}`,
            role: 'volunteer',
            title: `You claimed ${routeId} (${target.bundleId}) from ${target.hubName}.`,
            time: 'Just now',
            read: false,
          },
          ...prev.notifications,
        ],
      }));

      void blanketApi.claimBundle(target.bundleId, {
        volunteerId,
        volunteerEmail,
        shelterRequestId: matchingRequest?.id,
      })
        .then((response) => {
          const serverPickupPin = responsePin(response, 'pickupPin', 'pickupPIN', 'pin', 'PIN');
          const serverDeliveryPin = responsePin(response, 'deliveryPin', 'deliveryPIN', 'pin', 'PIN');
          if (!serverPickupPin && !serverDeliveryPin) return;
          setData((prev) => ({
            ...prev,
            volunteerRoutes: prev.volunteerRoutes.map((route) =>
              route.id === routeId
                ? {
                    ...route,
                    pickupPin: serverPickupPin ?? route.pickupPin,
                    deliveryPin: serverDeliveryPin ?? route.deliveryPin,
                    pinCode: serverDeliveryPin ?? route.pinCode,
                  }
                : route
            ),
            donations: prev.donations.map((item) =>
              item.id === target.bundleId
                ? {
                    ...item,
                    pickupPin: serverPickupPin ?? item.pickupPin,
                    deliveryPin: serverDeliveryPin ?? item.deliveryPin,
                  }
                : item
            ),
          }));
        })
        .catch((error: unknown) => {
          pushToast(
            error instanceof Error ? `Route saved locally, but could not sync: ${error.message}` : 'Route saved locally, but could not sync to the server.',
            'error',
          );
        });

      pushToast(`Route ${routeId} claimed for ${target.bundleId}.`);
      return newRoute;
    },
    [
      currentUser?.email,
      currentUser?.id,
      data.donations,
      data.pickups,
      data.shelterRequests,
      data.volunteerProfile.email,
      data.volunteerProfile.id,
      data.volunteerProfile.fullName,
      data.volunteerRoutes.length,
      pushToast,
    ]
  );

  const advanceRouteStatus = useCallback(
    (routeId: string, nextStatus: RouteStatus, verificationPin?: string) => {
      const targetRoute = data.volunteerRoutes.find((route) => route.id === routeId);
      if (!targetRoute) return false;
      if (nextStatus === 'Picked Up' || nextStatus === 'Delivered') {
        const expectedPin = nextStatus === 'Picked Up'
          ? targetRoute.pickupPin
          : targetRoute.deliveryPin ?? targetRoute.pinCode;
        const enteredPin = typeof verificationPin === 'string' ? verificationPin.trim() : '';
        if (
          !/^\d{4}$/.test(enteredPin) ||
          !expectedPin ||
          readPin(enteredPin) !== readPin(expectedPin)
        ) {
          pushToast(
            nextStatus === 'Picked Up'
              ? 'The pickup PIN is incorrect. Ask the donor to confirm the 4-digit PIN.'
              : 'The delivery PIN is incorrect. Ask the recipient to confirm the 4-digit PIN.',
            'error',
          );
          return false;
        }
      }

      const stepMap: Record<RouteStatus, number> = {
        Claimed: 1,
        'Picked Up': 2,
        'In Transit': 3,
        Delivered: 4,
      };

      setData((prev) => {
        const target = prev.volunteerRoutes.find((r) => r.id === routeId);
        return {
          ...prev,
          volunteerRoutes: prev.volunteerRoutes.map((r) =>
            r.id === routeId
              ? {
                  ...r,
                  status: nextStatus,
                  stepIndex: stepMap[nextStatus],
                  completedDate: nextStatus === 'Delivered' ? 'Dec 19, 2026' : r.completedDate,
                }
              : r
          ),
          volunteerProfile:
            nextStatus === 'Delivered'
              ? {
                  ...prev.volunteerProfile,
                  completedDeliveries: prev.volunteerProfile.completedDeliveries + 1,
                }
              : prev.volunteerProfile,
          donations: target
            ? prev.donations.map((d) =>
                d.id === target.bundleId
                  ? {
                      ...d,
                      status:
                        nextStatus === 'Delivered'
                          ? 'Delivered'
                          : nextStatus === 'In Transit'
                          ? 'In Transit'
                          : 'Claimed',
                    routeStatus: nextStatus.toUpperCase(),
                    }
                  : d
              )
            : prev.donations,
          shelterRequests: targetRoute.shelterRequestId &&
            (nextStatus === 'In Transit' || nextStatus === 'Delivered')
            ? prev.shelterRequests.map((request) =>
                request.id === targetRoute.shelterRequestId
                  ? {
                      ...request,
                      status: nextStatus === 'Delivered' ? 'Delivered' : 'In Transit',
                      blanketsDelivered: nextStatus === 'Delivered'
                        ? request.blanketsNeeded
                        : request.blanketsDelivered,
                      jacketsDelivered: nextStatus === 'Delivered'
                        ? request.jacketsNeeded
                        : request.jacketsDelivered,
                      timeline: request.timeline.map((step) => {
                        const label = step.label.toLowerCase();
                        if (nextStatus === 'Delivered') {
                          return { ...step, state: 'done' as const, detail: label.includes('deliver') ? 'Verified delivery completed' : step.detail };
                        }
                        return label.includes('transit')
                          ? { ...step, state: 'active' as const, detail: 'Volunteer is en route to the destination' }
                          : step;
                      }),
                    }
                  : request
              )
            : prev.shelterRequests,
          notifications: [
            {
              id: `n-${Date.now()}`,
              role: 'volunteer',
              title: `Route ${routeId} updated to ${nextStatus}.`,
              time: 'Just now',
              read: false,
            },
            ...prev.notifications,
          ],
        };
      });

      const targetBundleId = data.volunteerRoutes.find((route) => route.id === routeId)?.bundleId;
      if (targetBundleId) {
        void blanketApi.updateBundleStatus(targetBundleId, nextStatus).catch((error: unknown) => {
          pushToast(
            error instanceof Error ? `Route status saved locally, but could not sync: ${error.message}` : 'Route status saved locally, but could not sync to the server.',
            'error',
          );
        });
        if (nextStatus === 'Delivered') {
          void blanketApi.confirmDelivery({
            bundleId: targetBundleId,
            routeId,
            status: nextStatus,
          }).catch((error: unknown) => {
            pushToast(
              error instanceof Error ? `Delivery confirmation could not sync: ${error.message}` : 'Delivery confirmation could not sync to the server.',
              'error',
            );
          });
        }
      }

      pushToast(`Route ${routeId} marked as ${nextStatus}.`);
      return true;
    },
    [data.volunteerRoutes, pushToast]
  );

  const submitNeedHelpRequest = useCallback(
    (input: NewRequestInput) => {
      const score =
        (input.noShelterTonight ? 2 : 0) +
        (input.vulnerableMembers ? 1 : 0) +
        (input.zeroBlankets ? 1 : 0);
      const priority: PriorityLevel = score >= 3 ? 'CRITICAL' : score >= 1 ? 'HIGH' : 'NORMAL';
      const reqId = `REQ-${Date.now()}`;
      const deliveryPin = generatePin();
      const requesterId = String(currentUser?.id || data.needHelpProfile.id).trim();
      const requesterEmail = String(currentUser?.email || data.needHelpProfile.email).trim().toLowerCase();
      const submittedAt = new Date();

      const newReq: ShelterRequest = {
        id: reqId,
        requesterId,
        requesterEmail,
        createdBy: requesterId,
        requesterName: data.needHelpProfile.fullName,
        accountType: data.needHelpProfile.accountType,
        city: input.city,
        area: input.address,
        coordinates: input.coordinates,
        deliveryPin,
        blanketsNeeded: input.blankets,
        blanketsDelivered: 0,
        jacketsNeeded: input.jackets,
        jacketsDelivered: 0,
        peopleCount: input.peopleCount,
        priority,
        status: 'Pending',
        submittedDate: submittedAt.toLocaleDateString(),
        summary:
          input.notes?.trim() ||
          `Request for ${input.peopleCount} people needing ${input.blankets} blankets and ${input.jackets} jackets.`,
        notes: input.notes,
        isMine: true,
        timeline: [
          { label: 'Request Submitted', detail: `${submittedAt.toLocaleString()} · Just now`, state: 'done' },
          { label: 'Priority Assessed', detail: `${priority} · Auto-assessed from urgency form`, state: 'done' },
          { label: 'Awaiting Volunteer', detail: 'Matching with a nearby volunteer driver', state: 'active' },
          { label: 'Pickup Scheduled', detail: 'Pending claim', state: 'pending' },
          { label: 'Items Picked Up', detail: 'Pending pickup', state: 'pending' },
          { label: 'In Transit', detail: 'Pending dispatch', state: 'pending' },
          { label: 'Delivered', detail: 'Awaiting delivery confirmation', state: 'pending' },
        ],
      };

      setData((prev) => ({
        ...prev,
        shelterRequests: [newReq, ...prev.shelterRequests],
        notifications: [
          {
            id: `n-${Date.now()}`,
            role: 'need-help',
            title: `Request ${reqId} submitted with ${priority} priority.`,
            time: 'Just now',
            read: false,
          },
          {
            id: `n-volunteer-${Date.now()}`,
            role: 'volunteer',
            title: `New ${priority.toLowerCase()} request ${reqId}: ${input.blankets} blankets and ${input.jackets} jackets.`,
            time: 'Just now',
            read: false,
          },
          ...prev.notifications,
        ],
      }));

      void blanketApi.createShelterRequest({
        shelterId: newReq.id,
        name: newReq.requesterName,
        requestType: data.needHelpProfile.accountType === 'Individual / Family' ? 'INDIVIDUAL' : 'SHELTER',
        requestedBy: requesterEmail,
        requesterId,
        requesterEmail,
        createdBy: requesterId,
        area: newReq.area,
        city: newReq.city,
        state: data.needHelpProfile.state,
        pinCode: data.needHelpProfile.pinCode,
        peopleCount: newReq.peopleCount,
        neededBlankets: newReq.blanketsNeeded,
        neededJackets: newReq.jacketsNeeded,
        priority: newReq.priority,
        noShelterTonight: input.noShelterTonight,
        vulnerableGroup: input.vulnerableMembers,
        zeroBlankets: input.zeroBlankets,
        notes: newReq.notes,
        coordinates: newReq.coordinates,
        deliveryPin,
      }).then((response) => {
        const serverDeliveryPin = responsePin(response, 'handoverPin', 'deliveryPin', 'deliveryPIN', 'pin', 'PIN');
        const serverRequest = response && typeof response === 'object' && 'shelter' in response
          ? response.shelter as Record<string, unknown>
          : undefined;
        setData((prev) => ({
          ...prev,
          shelterRequests: prev.shelterRequests.map((request) =>
            request.id === newReq.id
              ? {
                  ...request,
                  deliveryPin: serverDeliveryPin ?? request.deliveryPin,
                  status: serverRequest?.status
                    ? shelterRequestStatus(serverRequest.status)
                    : request.status,
                }
              : request
          ),
        }));
      }).catch((error: unknown) => {
        pushToast(
          error instanceof Error ? `Request saved locally, but could not sync: ${error.message}` : 'Shelter request saved locally, but could not sync to the server.',
          'error',
        );
      });

      pushToast(`Request ${reqId} submitted (${priority} priority).`);
      return newReq;
    },
    [
      currentUser?.email,
      currentUser?.id,
      data.needHelpProfile.accountType,
      data.needHelpProfile.email,
      data.needHelpProfile.fullName,
      data.needHelpProfile.id,
      data.needHelpProfile.pinCode,
      data.needHelpProfile.state,
      pushToast,
    ]
  );

  const updateVolunteerProfile = useCallback(
    (patch: Partial<VolunteerProfile>) => {
      setData((prev) => ({ ...prev, volunteerProfile: { ...prev.volunteerProfile, ...patch } }));
      void blanketApi.updateProfile({ role: 'volunteer', ...patch }).catch((error: unknown) => {
        pushToast(
          error instanceof Error ? `Profile saved locally, but could not sync: ${error.message}` : 'Profile saved locally, but could not sync to the server.',
          'error',
        );
      });
      pushToast('Volunteer profile changes saved.');
    },
    [pushToast]
  );

  const updateDonorProfile = useCallback(
    (patch: Partial<DonorProfile>) => {
      setData((prev) => ({ ...prev, donorProfile: { ...prev.donorProfile, ...patch } }));
      void blanketApi.updateProfile({ role: 'donor', ...patch }).catch((error: unknown) => {
        pushToast(
          error instanceof Error ? `Profile saved locally, but could not sync: ${error.message}` : 'Profile saved locally, but could not sync to the server.',
          'error',
        );
      });
      pushToast('Donor profile changes saved.');
    },
    [pushToast]
  );

  const updateNeedHelpProfile = useCallback(
    (patch: Partial<NeedHelpProfile>) => {
      setData((prev) => ({ ...prev, needHelpProfile: { ...prev.needHelpProfile, ...patch } }));
      void blanketApi.updateProfile({ role: 'need-help', ...patch }).catch((error: unknown) => {
        pushToast(
          error instanceof Error ? `Profile saved locally, but could not sync: ${error.message}` : 'Profile saved locally, but could not sync to the server.',
          'error',
        );
      });
      pushToast('Account settings saved.');
    },
    [pushToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.role === activeRole ? { ...n, read: true } : n
      ),
    }));
  }, [activeRole]);

  const reviewShelterRequest = useCallback(
    (requestId: string, approved: boolean) => {
      setData((prev) => ({
        ...prev,
        shelterRequests: prev.shelterRequests.map((request) =>
          request.id === requestId
            ? {
                ...request,
                status: approved ? 'Pickup Scheduled' : 'Pending',
                assignedVolunteer: approved ? 'Awaiting matching volunteer' : request.assignedVolunteer,
                timeline: request.timeline.map((step, index) =>
                  approved
                    ? index === 1
                      ? { ...step, state: 'done' as const, detail: 'Approved by a volunteer' }
                      : index === 2
                        ? { ...step, state: 'active' as const, detail: 'Waiting for pickup claim' }
                        : step
                    : step
                ),
              }
            : request
        ),
        notifications: [
          {
            id: `n-${Date.now()}`,
            role: 'need-help',
            title: `Request ${requestId} was ${approved ? 'approved for pickup' : 'returned for review'}.`,
            time: 'Just now',
            read: false,
          },
          ...prev.notifications,
        ],
      }));

      void blanketApi.reviewShelterRequest({
        shelterId: requestId,
        approved,
        status: approved ? 'Pickup Scheduled' : 'Pending',
      }).catch((error: unknown) => {
        pushToast(
          error instanceof Error ? `Request review could not sync: ${error.message}` : 'Request review could not sync to the server.',
          'error',
        );
      });

      pushToast(
        approved
          ? `Request ${requestId} approved and ready for pickup.`
          : `Request ${requestId} needs further review.`,
        approved ? 'success' : 'warning'
      );
    },
    [pushToast]
  );

  return (
    <AppContext.Provider
      value={{
        view,
        setView,
        activePublicSection,
        setActivePublicSection,
        scrollToPublicSection,
        isAuthenticated,
        currentUser,
        authToken,
        isLoadingLiveData,
        isRefreshingLiveData,
        refreshLiveData,
        activeRole,
        authInitialTab,
        authInitialRole,
        openAuth,
        login,
        signup,
        logout,
        deleteAccount,
        selectedDonateHubId,
        setSelectedDonateHubId,
        hubs: data.hubs,
        donations: data.donations,
        donorDonations,
        pickups: data.pickups,
        volunteerRoutes: data.volunteerRoutes,
        shelterRequests: data.shelterRequests,
        notifications: data.notifications,
        volunteerProfile: data.volunteerProfile,
        donorProfile: data.donorProfile,
        needHelpProfile: data.needHelpProfile,
        registerDonation,
        addCollectionPoint,
        claimPickup,
        advanceRouteStatus,
        submitNeedHelpRequest,
        updateVolunteerProfile,
        updateDonorProfile,
        updateNeedHelpProfile,
        markAllNotificationsRead,
        reviewShelterRequest,
        openDirections,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
