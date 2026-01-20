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

export type Tournament = {
  id: string;
  name: string;
  category: string;
  startDate: string;
  endDate: string;
  status: 'open_for_registration' | 'in_progress' | 'completed';
  maxAttendees: number;
  currentAttendees: number;
  bannerImage?: string;
};

export type Booking = {
  id: string;
  court: string;
  time: string;
  player: string;
  status: 'Confirmed' | 'Pending';
};
