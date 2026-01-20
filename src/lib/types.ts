export type UserRole = 'Club Administrador' | 'Recepción' | 'Profesor' | 'Jugador' | 'Contabilidad';

export type Player = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Professional';
  joinDate: string;
  bookings: number;
  status: 'Active' | 'Inactive';
  avatar?: string;
};

export type Pair = {
  player1Id: string;
  player2Id: string;
};

export type Tournament = {
  id: string;
  name: string;
  category: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  status: 'open_for_registration' | 'in_progress' | 'completed';
  maxAttendees: number;
  currentAttendees: number;
  bannerImage?: string;
  registeredPairs?: Pair[];
  allocatedCourtNames?: string[];
};

export type Booking = {
  id: string;
  court: string;
  time: string;
  player: string;
  status: 'Confirmed' | 'Pending';
};

// This represents the structure of the User document in Firestore
export type UserProfile = {
  id: string;
  name: string;
  email: string;
  type: UserRole;
};

// This represents the structure of the Court object within the Club document
export type Court = {
  name: string;
  location: string;
  features: string[];
}
