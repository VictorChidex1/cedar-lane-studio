export type TeamMember = {
  id: string
  name: string
  role: string
  specialties: string[]
  bio: string
  imageUrl: string
  active: boolean
  bookable: boolean
}

// Fictional prototype profiles. Keep this record shape ready for a future
// Firestore `staffMembers/{id}` collection and backend-managed eligibility.
export const teamMembers: TeamMember[] = [
  {
    id: 'staff_amelia_hart',
    name: 'Amelia Hart',
    role: 'Senior Hair Stylist',
    specialties: ['Signature Haircuts', 'Hair Styling', 'Blowouts', 'Hair Treatments', 'Hair Colouring'],
    bio: 'Amelia enjoys helping clients discover styles that complement their personality and everyday lifestyle.',
    imageUrl: '/team/amelia-hart.webp',
    active: true,
    bookable: true,
  },
  {
    id: 'staff_olivia_bennett',
    name: 'Olivia Bennett',
    role: 'Skincare & Beauty Specialist',
    specialties: ['Signature Facials', 'Skincare Treatments', 'Skin Hydration', 'Beauty Consultations'],
    bio: 'Olivia focuses on personalised skincare experiences that help clients feel refreshed, confident and cared for.',
    imageUrl: '/team/olivia-bennett.webp',
    active: true,
    bookable: true,
  },
  {
    id: 'staff_daniel_brooks',
    name: 'Daniel Brooks',
    role: 'Senior Wellness Therapist',
    specialties: ['Relaxation Massage', 'Hot Stone Therapy', 'Aromatherapy', 'Body Treatments'],
    bio: 'Daniel creates calming treatment experiences centred around relaxation, comfort and personal wellbeing.',
    imageUrl: '/team/daniel-brooks.webp',
    active: true,
    bookable: true,
  },
  {
    id: 'staff_sophie_reed',
    name: 'Sophie Reed',
    role: 'Nail & Beauty Technician',
    specialties: ['Classic Manicures', 'Luxury Pedicures', 'Brow Shaping', 'Nail Care'],
    bio: 'Sophie pays attention to the little details, delivering polished beauty treatments in a welcoming environment.',
    imageUrl: '/team/sophie-reed.webp',
    active: true,
    bookable: true,
  },
]

export function getBookableTeamMembers() {
  return teamMembers.filter((member) => member.active && member.bookable)
}

export function getBookableTeamMemberById(id: string | null) {
  if (!id) return undefined
  return getBookableTeamMembers().find((member) => member.id === id)
}
