export const serviceCategories = ["Hair", "Beauty", "Wellbeing"] as const;

export type ServiceCategory = (typeof serviceCategories)[number];

export type Service = {
  id: string;
  slug: string;
  name: string;
  category: ServiceCategory;
  description: string;
  durationMinutes: number;
  price: {
    amount: number;
    currencyCode: string;
  };
  imageUrl: string;
  imageAlt: string;
  featured: boolean;
  active: boolean;
};

// Prototype seed catalogue. Replace this source with the callable Functions
// service catalogue adapter when backend integration is enabled.
export const serviceCatalog: Service[] = [
  {
    id: "svc_signature_haircut_styling",
    slug: "signature-haircut-styling",
    name: "Signature Haircut & Styling",
    category: "Hair",
    description:
      "A personalised haircut finished with professional styling to complement your look.",
    durationMinutes: 60,
    price: { amount: 55, currencyCode: "USD" },
    imageUrl: "/services/signature-haircut-styling.webp",
    imageAlt: "A stylist shaping a client’s hair in a calm, plant-filled salon",
    featured: true,
    active: true,
  },

  {
    id: "svc_wash_blow_dry",
    slug: "wash-and-blow-dry",
    name: "Wash & Blow Dry",
    category: "Hair",
    description:
      "A refreshing hair wash followed by a smooth, voluminous professional blow-dry.",
    durationMinutes: 45,
    price: { amount: 35, currencyCode: "USD" },
    imageUrl: "/services/wash-and-blow-dry.webp",
    imageAlt:
      "A stylist creating a smooth, voluminous blow-dry with a round brush",
    featured: false,
    active: true,
  },
  {
    id: "svc_deep_conditioning_treatment",
    slug: "deep-conditioning-treatment",
    name: "Deep Conditioning Treatment",
    category: "Hair",
    description:
      "A nourishing treatment designed to restore moisture, improve softness and support healthier-looking hair.",
    durationMinutes: 45,
    price: { amount: 40, currencyCode: "USD" },
    imageUrl: "/services/deep-conditioning-treatment.webp",
    imageAlt:
      "A stylist applying a nourishing conditioning treatment at a wash basin",
    featured: false,
    active: true,
  },
  {
    id: "svc_full_hair_colour",
    slug: "full-hair-colour",
    name: "Full Hair Colour",
    category: "Hair",
    description:
      "A personalised colour service to refresh your appearance with a rich, even finish.",
    durationMinutes: 120,
    price: { amount: 95, currencyCode: "USD" },
    imageUrl: "/services/full-hair-colour.webp",
    imageAlt: "A colourist applying hair colour with a tint brush",
    featured: false,
    active: true,
  },
  {
    id: "svc_signature_facial",
    slug: "signature-facial",
    name: "Signature Facial",
    category: "Beauty",
    description:
      "A relaxing facial treatment featuring cleansing, exfoliation and hydration tailored to individual skin needs.",
    durationMinutes: 60,
    price: { amount: 65, currencyCode: "USD" },
    imageUrl: "/services/signature-facial.webp",
    imageAlt:
      "A relaxing beauty treatment in the warm, light-filled Cedar Lane studio",
    featured: true,
    active: true,
  },
  {
    id: "svc_classic_manicure",
    slug: "classic-manicure",
    name: "Classic Manicure",
    category: "Beauty",
    description:
      "Nail shaping, cuticle care and a polished finish for beautifully maintained hands.",
    durationMinutes: 45,
    price: { amount: 30, currencyCode: "USD" },
    imageUrl: "/services/classic-manicure.webp",
    imageAlt:
      "A nail technician applying a neutral polish during a classic manicure",
    featured: false,
    active: true,
  },
  {
    id: "svc_luxury_pedicure",
    slug: "luxury-pedicure",
    name: "Luxury Pedicure",
    category: "Beauty",
    description:
      "A complete foot-care experience with soaking, exfoliation, nail care and finishing polish.",
    durationMinutes: 60,
    price: { amount: 40, currencyCode: "USD" },
    imageUrl: "/services/luxury-pedicure.webp",
    imageAlt: "A specialist providing foot care during a relaxing pedicure",
    featured: false,
    active: true,
  },
  {
    id: "svc_brow_shaping_definition",
    slug: "brow-shaping-and-definition",
    name: "Brow Shaping & Definition",
    category: "Beauty",
    description:
      "Professional brow grooming and shaping to complement your natural features.",
    durationMinutes: 30,
    price: { amount: 25, currencyCode: "USD" },
    imageUrl: "/services/brow-shaping-and-definition.webp",
    imageAlt: "A brow artist brushing and shaping a client's eyebrows",
    featured: false,
    active: true,
  },
  {
    id: "svc_relaxation_massage",
    slug: "relaxation-massage",
    name: "Relaxation Massage",
    category: "Wellbeing",
    description:
      "A calming full-body massage designed to encourage relaxation and ease everyday tension.",
    durationMinutes: 60,
    price: { amount: 75, currencyCode: "USD" },
    imageUrl: "/services/relaxation-massage.webp",
    imageAlt:
      "A client relaxing during a calming massage in a softly lit studio",
    featured: true,
    active: true,
  },
  {
    id: "svc_hot_stone_therapy",
    slug: "hot-stone-therapy",
    name: "Hot Stone Therapy",
    category: "Wellbeing",
    description:
      "A soothing massage experience incorporating warmed stones to promote relaxation.",
    durationMinutes: 75,
    price: { amount: 90, currencyCode: "USD" },
    imageUrl: "/services/hot-stone-therapy.webp",
    imageAlt: "A therapist placing warmed stones during a hot stone massage",
    featured: false,
    active: true,
  },
  {
    id: "svc_aromatherapy_experience",
    slug: "aromatherapy-experience",
    name: "Aromatherapy Experience",
    category: "Wellbeing",
    description:
      "A restorative treatment incorporating aromatic essential oils and gentle massage techniques.",
    durationMinutes: 60,
    price: { amount: 80, currencyCode: "USD" },
    imageUrl: "/services/aromatherapy-experience.webp",
    imageAlt:
      "Essential oils and botanicals prepared for an aromatherapy treatment",
    featured: false,
    active: true,
  },
  {
    id: "svc_body_renewal_treatment",
    slug: "body-renewal-treatment",
    name: "Body Renewal Treatment",
    category: "Wellbeing",
    description:
      "A full-body exfoliation experience designed to leave skin feeling refreshed and smooth.",
    durationMinutes: 60,
    price: { amount: 70, currencyCode: "USD" },
    imageUrl: "/services/body-renewal-treatment.webp",
    imageAlt:
      "A therapist exfoliating a client's forearm during a body renewal treatment",
    featured: false,
    active: true,
  },
];

export function getActiveServices() {
  return serviceCatalog.filter((service) => service.active);
}

export function getFeaturedServices() {
  return serviceCatalog.filter((service) => service.active && service.featured);
}

export function getServiceBySlug(slug: string | undefined) {
  return serviceCatalog.find((service) => service.slug === slug);
}
