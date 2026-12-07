export type FaqCategory = 'Booking & appointments' | 'Changes & cancellations' | 'Services & payments' | 'General information'

export type Faq = {
  id: string
  category: FaqCategory
  question: string
  answer: string
}

// Prototype guidance only. Update operational answers when the related booking
// features and Cedar Lane Studio policies are confirmed.
export const faqs: Faq[] = [
  {
    id: 'book-an-appointment',
    category: 'Booking & appointments',
    question: 'How do I book an appointment?',
    answer: 'Browse the services, choose a treatment and, if you prefer, start from a team member’s profile. Date and time selection and final appointment confirmation are not connected in this prototype yet.',
  },
  {
    id: 'choose-team-member',
    category: 'Booking & appointments',
    question: 'Can I choose a specific team member?',
    answer: 'Yes. Start from a team member’s profile using “Explore appointments” and that person stays selected while you choose a service. Live staff availability is not connected yet.',
  },
  {
    id: 'multiple-services',
    category: 'Booking & appointments',
    question: 'Can I book more than one service at a time?',
    answer: 'The current prototype supports choosing one service at a time. Combined or back-to-back service appointments are not available yet.',
  },
  {
    id: 'reschedule-appointment',
    category: 'Changes & cancellations',
    question: 'Can I reschedule my appointment?',
    answer: 'Rescheduling is not available in this prototype. Appointment management will be connected as the booking system is completed.',
  },
  {
    id: 'cancel-appointment',
    category: 'Changes & cancellations',
    question: 'What happens if I need to cancel?',
    answer: 'Cancellation controls and a cancellation policy have not been configured. Any eligibility rules or conditions will be confirmed before real bookings are accepted.',
  },
  {
    id: 'arrive-late',
    category: 'Changes & cancellations',
    question: 'What happens if I arrive late?',
    answer: 'A late-arrival policy and public contact channel have not been set for this prototype. Please check the confirmed studio guidance once it is published.',
  },
  {
    id: 'choose-service',
    category: 'Services & payments',
    question: 'How do I know which service is right for me?',
    answer: 'Compare each service’s description, estimated duration and demo price on the Services page. Personalized consultations are not available through this prototype yet.',
  },
  {
    id: 'service-prices',
    category: 'Services & payments',
    question: 'Are service prices displayed on the website?',
    answer: 'Yes. The Services page displays descriptions, estimated durations and fictional demonstration prices in USD. Live service pricing and durations will come from the backend once integration is complete.',
  },
  {
    id: 'payment-at-booking',
    category: 'Services & payments',
    question: 'Do I need to pay when booking?',
    answer: 'Payments and deposits are not enabled in this prototype. Accepted payment methods and any payment requirements have not yet been determined.',
  },
  {
    id: 'contact-cedar-lane',
    category: 'General information',
    question: 'How can I contact Cedar Lane Studio?',
    answer: 'Visit the Contact page to find the studio address, call or email Cedar Lane, view the location map, and preview the enquiry form. Messages entered in the form are not sent or saved yet.',
  },
]
