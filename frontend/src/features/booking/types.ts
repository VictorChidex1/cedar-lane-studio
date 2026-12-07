export type AppointmentStatus = "confirmed" | "cancelled" | "completed";

export type AppointmentService = {
  name: string;
  durationMinutes: number;
  price: { amount: number; currencyCode: string };
  imageUrl: string;
  imageAlt: string;
};

export type AppointmentStaff = {
  name: string;
  role: string;
};

export type Appointment = {
  id: string;
  customerId: string;
  staffId: string;
  serviceId: string;
  startAt: string;
  endAt: string;
  status: AppointmentStatus;
  service: AppointmentService;
  staff: AppointmentStaff;
  canCancel: boolean;
  cancellationDeadline: string;
  timeZone: string;
};

export type AvailabilitySlot = { startAt: string; endAt: string };

export type AvailabilityDay = { date: string; slots: AvailabilitySlot[] };

export type AvailabilityResult = {
  timeZone: string;
  days: AvailabilityDay[];
};
