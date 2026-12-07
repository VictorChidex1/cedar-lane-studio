export type Testimonial = {
  id: string;
  name: string;
  service: string;
  rating: number;
  review: string;
  imageUrl: string;
  isDemo: boolean;
};

// Fictional prototype reviews. Replace these records with approved customer
// submissions before presenting testimonials as real customer feedback.
export const testimonials: Testimonial[] = [
  {
    id: "testimonial-emily-carter",
    name: "Emily Carter",
    service: "Signature Haircut & Styling",
    rating: 5,
    review:
      "Amelia understood exactly what I wanted. The entire experience was wonderful, and I left feeling more confident than ever.",
    imageUrl: "/testimonials/emily-carter.webp",
    isDemo: true,
  },
  {
    id: "testimonial-sophia-mitchell",
    name: "Sophia Mitchell",
    service: "Signature Facial",
    rating: 5,
    review:
      "Such a beautiful experience. The atmosphere was calming, the service was thoughtful, and my skin felt refreshed afterwards.",
    imageUrl: "/testimonials/sophia-mitchell.webp",
    isDemo: true,
  },
  {
    id: "testimonial-jessica-williams",
    name: "Jessica Williams",
    service: "Relaxation Massage",
    rating: 5,
    review:
      "I genuinely needed a moment to unwind, and Cedar Lane delivered exactly that. Everything felt peaceful and welcoming.",
    imageUrl: "/testimonials/jessica-williams.webp",
    isDemo: true,
  },
  {
    id: "testimonial-rachel-morgan",
    name: "Rachel Morgan",
    service: "Classic Manicure",
    rating: 5,
    review:
      "The attention to detail was impressive. My nails looked beautiful, and I really appreciated how welcoming everyone was.",
    imageUrl: "/testimonials/rachel-morgan.webp",
    isDemo: true,
  },
];
