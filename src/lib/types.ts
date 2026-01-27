export type UserRole = 'Club Administrador' | 'Recepción' | 'Profesor' | 'Jugador' | 'Contabilidad';

export type Pair = {
  player1Id: string;
  player2Id?: string | null;
};

export type Match = {
  matchId: string;
  pair1: Pair;
  pair2: Pair;
  score?: string;
  winner?: Pair;
  round: string;
  zone: string;
};

export type Tournament = {
  id: string;
  name: string;
  genderCategory: string;
  skillCategory: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  status: 'open_for_registration' | 'in_progress' | 'completed';
  maxAttendees: number;
  bannerImage?: string;
  registeredPairs?: Pair[];
  allocatedCourtNames?: string[];
  fixture?: Match[];
  cost?: number;
  policy?: string;
};

export type Booking = {
  id: string;
  courtId: string;
  courtName: string;
  userId: string;
  playerName: string;
  date: string;
  time: string;
  duration: number;
  type:
    | 'Player Booking'
    | 'Private Class'
    | 'Monthly Subscription'
    | 'Tournament'
    | 'Maintenance';
  status: 'Confirmed' | 'Pending Payment' | 'Cancelled';
};

// This represents the structure of the User document in Firestore
export type UserProfile = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  type: UserRole;
  status: 'Active' | 'Inactive';
  avatar?: string;
  bookings?: number;
  joinDate?: string;
  preferredPosition?: 'Drive' | 'Reves';
  category?: 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6' | 'C7' | 'C8';
  individualPoints?: number;
  pairPoints?: number;
};

// This represents the structure of the Court object within the Club document
export type Court = {
  name: string;
  location: string;
  features: string[];
}
