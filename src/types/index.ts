export type UserRole = 'client' | 'driver';

export type RequestStatus =
  | 'waiting'
  | 'accepted'
  | 'on_way'
  | 'arrived'
  | 'completed'
  | 'cancelled';

export type DriverStatus = 'available' | 'busy' | 'offline';

export interface GeoLocation {
  latitude: number;
  longitude: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  createdAt: any;
  // Driver specific
  cnh?: string;
  vehicleModel?: string;
  vehiclePlate?: string;
  status?: DriverStatus;
  location?: GeoLocation;
  rating?: number;
  totalRatings?: number;
  totalServices?: number;
  earnings?: number;
  // Client specific
  profilePhoto?: string;
}

export interface ServiceRequest {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  driverId?: string;
  driverName?: string;
  driverPhone?: string;
  driverVehicleModel?: string;
  driverVehiclePlate?: string;
  driverLocation?: GeoLocation;
  status: RequestStatus;
  clientLocation: GeoLocation;
  clientAddress?: string;
  destinationAddress?: string;
  vehiclePhoto?: string;
  vehicleModel?: string;
  vehiclePlate?: string;
  problemDescription?: string;
  estimatedValue?: number;
  serviceType?: string;
  createdAt: any;
  updatedAt?: any;
  completedAt?: any;
  completionPhoto?: string;
}

export interface Rating {
  id: string;
  requestId: string;
  clientId: string;
  driverId: string;
  rating: number;
  comment?: string;
  tags?: string[];
  createdAt: any;
}

// Navigation types
export type AuthStackParamList = {
  Login: undefined;
  RegisterClient: undefined;
  RegisterDriver: undefined;
};

export type ClientStackParamList = {
  ClientTabs: undefined;
  RequestService: undefined;
  Tracking: { requestId: string };
  Rating: { requestId: string; driverName: string; driverVehiclePlate: string };
};

export type ClientTabParamList = {
  HomeMap: undefined;
  History: undefined;
};

export type DriverStackParamList = {
  DriverTabs: undefined;
  ServiceRequest: { requestId: string };
  Navigation: { requestId: string };
  Completion: { requestId: string };
};

export type DriverTabParamList = {
  DriverHome: undefined;
  Earnings: undefined;
};
