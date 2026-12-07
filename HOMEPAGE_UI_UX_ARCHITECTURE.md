# Cedar Lane Studio — Public Homepage UI/UX & Experience Architecture

**Document:** `HOMEPAGE_UI_UX_ARCHITECTURE.md`  
**Route:** `/`  
**Application:** Cedar Lane Studio Appointment Booking & Management System  
**Stack:** React + TypeScript + Vite + Tailwind CSS + Framer Motion + Firebase Authentication + Cloud Functions + Cloud Firestore

---

# 1. Purpose

The public homepage is the primary entry point to Cedar Lane Studio's online appointment booking and management application.

It introduces the business, presents its services, helps potential customers understand the booking process, and directs visitors towards making an appointment.

The homepage should:

1. Introduce Cedar Lane Studio.
2. Explain the services offered.
3. Present the studio professionally.
4. Introduce available staff members.
5. Explain how customers can book appointments.
6. Provide clear access to the booking experience.
7. Answer common customer questions.
8. Build confidence through clear business information.
9. Provide an accessible experience across desktop, tablet and mobile devices.

The homepage is a public-facing experience. It is separate from the authenticated customer and admin application.

The design should feel modern, professional, welcoming, and easy to navigate.

---

# 2. Experience Model

The public experience follows this journey:

```text
DISCOVER THE BUSINESS
        ↓
UNDERSTAND THE SERVICES
        ↓
EXPLORE THE STUDIO
        ↓
MEET THE STAFF
        ↓
UNDERSTAND THE BOOKING PROCESS
        ↓
CHOOSE A SERVICE
        ↓
START BOOKING
        ↓
COMPLETE APPOINTMENT
```

The visitor should understand what Cedar Lane Studio offers and how to make an appointment without needing to contact the business manually.

The experience should reduce friction between discovering a service and reserving an appointment.

---

# 3. Route Architecture

The public-facing routes are:

```text
/
├── Homepage
├── /services
├── /services/:serviceId
├── /booking
├── /booking/confirmation/:appointmentId
├── /login
└── /register
```

Authenticated customer routes:

```text
/customer
├── /appointments
├── /appointments/:appointmentId
└── /profile
```

Admin routes:

```text
/admin
├── /dashboard
├── /services
├── /staff
├── /schedules
├── /appointments
└── /settings
```

The homepage must not expose private customer records, internal staff management information, or administrative functionality.

Public visitors should only access information intended for public display.

---

# 4. Global Homepage Shell

## Header

The header provides the primary navigation for the public homepage.

### Desktop layout

```text
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│  CEDAR LANE STUDIO    Home  Services  About  Contact          │
│                                             [Book Appointment]│
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### Mobile layout

```text
┌────────────────────────────────┐
│                                │
│  CEDAR LANE STUDIO       [Menu] │
│                                │
└────────────────────────────────┘
```

### Header responsibilities

- Display the business identity.
- Provide navigation to important homepage sections.
- Give visitors access to the services section.
- Provide a prominent booking CTA.
- Support mobile navigation.
- Maintain consistent spacing and alignment.

### Primary CTA

`Book an Appointment`

The CTA should direct visitors to the booking route.

Authentication requirements should be handled by the booking workflow rather than unnecessarily blocking visitors at the homepage.

---

# 5. Visual Direction

The homepage should communicate:

- Professionalism
- Trust
- Comfort
- Simplicity
- Quality service
- Organization
- Accessibility
- Convenience

The visual experience should feel like a professionally designed service-business website rather than a generic appointment booking template.

### Design principles

Use:

- Strong typography.
- Consistent spacing.
- Clear visual hierarchy.
- High-quality imagery where available.
- Restrained color usage.
- Subtle borders and shadows.
- Well-designed service cards.
- Consistent button styles.
- Clear section separation.
- Subtle Framer Motion transitions.

Avoid:

- Excessive gradients.
- Overly decorative layouts.
- Unnecessary animations.
- Crowded sections.
- Generic stock photography where authentic business imagery is available.
- Fake customer reviews.
- Unsupported business claims.
- Invented staff qualifications.
- Fake availability indicators.

The final design should use reusable design tokens and consistent component styling.

---

# 6. Hero Section

## Objective

Communicate the identity of Cedar Lane Studio and make the booking action immediately visible.

The hero section is the first major interaction point for visitors.

### Suggested structure

```text
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│  CEDAR LANE STUDIO                                           │
│                                                              │
│  Quality service,                                            │
│  conveniently booked.                [STUDIO IMAGE]           │
│                                                              │
│  Discover our services and book an appointment                │
│  at a time that works for you.                                │
│                                                              │
│  [Book an Appointment]   [Explore Services]                   │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### Content direction

Eyebrow:

`WELCOME TO CEDAR LANE STUDIO`

Headline:

**Quality service, conveniently booked.**

Supporting copy:

> Explore our services, choose your preferred staff member, and book an appointment online without the back-and-forth.

Primary CTA:

`Book an Appointment`

Secondary CTA:

`Explore Services`

The copy should remain adaptable to the actual services and business positioning confirmed for Cedar Lane Studio.

---

# 7. Hero Visual

The hero should feature a visual representation of the business.

Possible visual treatments:

- A genuine photograph of the studio.
- A photograph representing the services offered.
- A carefully designed brand composition.
- A product-style interface preview showing the booking experience.

The image should support the business identity rather than distract from the primary message.

Do not invent photographs of the actual business or present unrelated imagery as genuine studio photography.

If authentic photography is unavailable during development, use clearly replaceable placeholder assets.

---

# 8. Hero UX Flow

```text
VISITOR ARRIVES
      ↓
SEES BUSINESS IDENTITY
      ↓
UNDERSTANDS VALUE
      ↓
SEES PRIMARY CTA
      ↓
      ├── BOOK AN APPOINTMENT
      │          ↓
      │      BOOKING FLOW
      │
      └── EXPLORE SERVICES
                 ↓
           SERVICES SECTION
```

The primary action should remain visible without requiring excessive scrolling.

---

# 9. Introduction Section

## Objective

Provide a concise introduction to Cedar Lane Studio.

This section should establish what the business does and communicate its approach to customer service.

Suggested heading:

**A better way to plan your next appointment.**

Supporting direction:

Explain that customers can explore available services, select their preferred staff member, and manage their appointment through the online booking experience.

### Content requirements

- Business introduction.
- Brief explanation of the customer experience.
- Clear transition into the services section.

Do not invent the studio's history, location, awards, or business achievements.

Only publish factual business information that has been confirmed.

---

# 10. Services Section

## Objective

Help visitors understand what services Cedar Lane Studio offers.

Suggested heading:

**Explore our services.**

Supporting copy:

Find the service you need and choose an appointment that fits your schedule.

### Service card structure

```text
┌──────────────────────────────────────┐
│                                      │
│             SERVICE IMAGE            │
│                                      │
├──────────────────────────────────────┤
│                                      │
│  Service Name                         │
│                                      │
│  Short service description.           │
│                                      │
│  Duration: 45 minutes                 │
│  Price: $XX                           │
│                                      │
│  [View Details]                       │
│                                      │
└──────────────────────────────────────┘
```

The service information must originate from the business's configured services.

### Service card information

- Service name.
- Description.
- Price.
- Estimated duration.
- Image, when available.
- Booking action.

Prices and durations must not be hardcoded as real business information unless confirmed.

### Interaction

Selecting a service should open its details or begin the booking workflow with that service selected.

---

# 11. Service Details Experience

The service details experience should provide enough information for a customer to make an informed selection.

Suggested route:

`/services/:serviceId`

### Information displayed

- Service name.
- Full description.
- Price.
- Estimated duration.
- Relevant image.
- Booking CTA.

### Primary action

`Book This Service`

The selected service should be passed into the booking workflow.

The backend must independently verify that the service exists and is available before accepting an appointment request.

---

# 12. About Cedar Lane Studio

## Objective

Introduce the business and communicate its service philosophy.

Suggested heading:

**The experience starts with good service.**

This section should explain what customers can expect when interacting with Cedar Lane Studio.

Possible content:

- Business introduction.
- Approach to customer service.
- Studio environment.
- Commitment to organized appointments.
- Convenience of online booking.

### Visual direction

Use a balanced layout:

```text
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│  [BUSINESS IMAGE]       ABOUT CEDAR LANE STUDIO               │
│                                                              │
│                         A short introduction to the business │
│                         and the experience it provides.      │
│                                                              │
│                         [Explore Services]                    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

Only use confirmed business information.

---

# 13. Staff Section

## Objective

Introduce the professionals customers can select when making an appointment.

Suggested heading:

**Meet the people behind the service.**

### Staff card structure

```text
┌──────────────────────────────────────┐
│                                      │
│              STAFF PHOTO             │
│                                      │
│  Staff Member Name                   │
│  Role / Professional Title           │
│                                      │
│  Short professional introduction.    │
│                                      │
│  [Book with this staff member]        │
│                                      │
└──────────────────────────────────────┘
```

### Staff information

- Name.
- Profile photograph.
- Professional title or role.
- Public biography, if available.
- Publicly bookable status.

Only active staff members who are eligible for customer bookings should be displayed.

Private staff information, internal schedules, and administrative details must not be exposed.

### Interaction

Selecting a staff member should direct the customer into the booking experience with that staff member preselected where possible.

---

# 14. Booking Process Section

## Objective

Explain how customers can make an appointment.

Suggested heading:

**Booking your appointment is simple.**

Present the booking process as a sequence of understandable steps.

### Step 01 — Choose a Service

Browse the available services and select the one you need.

### Step 02 — Select Your Preferred Staff

Choose a staff member or use the available staff-selection options.

### Step 03 — Choose a Date and Time

View available appointment slots and select a suitable time.

### Step 04 — Confirm Your Appointment

Review the booking details and submit the appointment request.

### Step 05 — Receive Confirmation

Receive confirmation once the backend successfully creates the appointment.

### Visual representation

```text
┌───────────────┐
│ 01            │
│ CHOOSE SERVICE│
└───────┬───────┘
        ↓
┌───────────────┐
│ 02            │
│ SELECT STAFF  │
└───────┬───────┘
        ↓
┌───────────────┐
│ 03            │
│ DATE & TIME   │
└───────┬───────┘
        ↓
┌───────────────┐
│ 04            │
│ CONFIRM       │
└───────┬───────┘
        ↓
┌───────────────┐
│ 05            │
│ BOOKED        │
└───────────────┘
```

The section should communicate simplicity without implying that a time is guaranteed before the backend confirms the reservation.

---

# 15. Booking CTA Section

## Objective

Create a clear transition from browsing the homepage to making an appointment.

Suggested heading:

**Ready to book your next appointment?**

Supporting copy:

Choose your service, select a suitable time, and complete your booking online.

Primary CTA:

`Book an Appointment`

The CTA should navigate to:

`/booking`

### Booking interaction

The booking workflow must:

1. Retrieve the available services.
2. Allow the customer to select a service.
3. Allow staff selection.
4. Retrieve available appointment times.
5. Validate the requested appointment through the backend.
6. Confirm the appointment only after successful reservation.

The homepage must never independently determine or guarantee appointment availability.

---

# 16. Customer Testimonials Section

## Objective

Provide an opportunity to display genuine customer feedback.

Suggested heading:

**Experiences from our customers.**

### Testimonial card structure

```text
┌──────────────────────────────────────┐
│                                      │
│  "Customer feedback goes here."      │
│                                      │
│  Customer Name                       │
│  Verified / Approved Review          │
│                                      │
└──────────────────────────────────────┘
```

### Rules

- Display only genuine, approved customer feedback.
- Do not invent customer names.
- Do not generate fake ratings.
- Do not display private customer information.
- If no testimonials are available, omit the section or use an alternative business-information section.

Testimonials are optional and should not block homepage implementation.

---

# 17. FAQ Section

## Objective

Answer common questions before customers begin the booking process.

Suggested heading:

**Frequently asked questions.**

Potential questions:

### How do I book an appointment?

Customers can explore available services, choose a preferred staff member, select an available date and time, and submit their booking.

### Can I choose a preferred staff member?

Yes. Customers can select from staff members available for the chosen service.

### How do I know if my appointment is confirmed?

The application confirms an appointment after the backend successfully processes the reservation.

### Can I cancel an appointment?

Appointment cancellation is supported through the appointment management workflow, subject to the business's cancellation policy.

### Can I manage my appointments online?

Customers can access their appointments through the authenticated customer experience.

### What happens if my preferred time is unavailable?

The booking experience should communicate that the selected slot is unavailable and allow the customer to choose another available time.

Questions and answers should be reviewed against the actual business policies before publication.

---

# 18. Final CTA

## Objective

Give visitors one final opportunity to begin booking.

Suggested heading:

**Your next appointment starts here.**

Supporting copy:

Explore our services and book a convenient appointment with Cedar Lane Studio.

Primary CTA:

`Book an Appointment`

Secondary CTA:

`Explore Services`

The section should have strong visual contrast without excessive decoration.

---

# 19. Footer Architecture

The footer provides supporting business information and navigation.

Suggested structure:

```text
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│  CEDAR LANE STUDIO                                           │
│  A short business description.                               │
│                                                              │
│  EXPLORE             CUSTOMER                CONTACT         │
│  Home                Book Appointment       Business Email  │
│  Services            My Appointments        Phone           │
│  About               Sign In                Address         │
│  FAQ                                                         │
│                                                              │
│  © Cedar Lane Studio                                         │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

Only display contact information and business details that have been confirmed.

Do not create legal links to pages that do not exist.

---

# 20. Responsive Architecture

The homepage must provide a consistent experience across desktop, tablet, and mobile devices.

## Desktop

- Full navigation.
- Two-column hero layout.
- Multi-column service cards.
- Horizontal booking process visualization.
- Balanced image and text sections.
- Multi-column footer.

## Tablet

- Condensed navigation.
- Flexible hero layout.
- Two-column service cards where space permits.
- Adjusted section spacing.
- Responsive staff cards.

## Mobile

- Compact navigation.
- Mobile menu.
- Stacked hero layout.
- Single-column service cards.
- Vertical booking process.
- Full-width primary CTA where appropriate.
- Stacked footer sections.

### Mobile navigation

```text
┌────────────────────────────────┐
│ CEDAR LANE STUDIO        [MENU]│
└────────────────────────────────┘
```

### Mobile hero

```text
CEDAR LANE STUDIO

Quality service,
conveniently booked.

Supporting description.

[Book an Appointment]

[Explore Services]

       HERO IMAGE
```

No horizontal overflow should occur at supported viewport widths.

---

# 21. Motion Architecture

Framer Motion may be used to improve the experience and guide attention.

### Allowed animations

- Section fade-in.
- Slight vertical reveal.
- Service card entrance.
- Button hover transitions.
- Mobile menu transitions.
- FAQ expand/collapse.
- Subtle image transitions.
- Booking-step transitions.

### Avoid

- Constant looping animations.
- Excessive parallax.
- Large bouncing elements.
- Distracting background animations.
- Animations that delay access to important content.

### Principle

Motion should improve the experience, not compete with the content.

Respect the user's `prefers-reduced-motion` setting.

---

# 22. Component Architecture

Recommended React component structure:

```text
features/
└── homepage/
    │
    ├── pages/
    │   └── HomePage.tsx
    │
    ├── components/
    │   ├── HomeHeader.tsx
    │   ├── MobileNavigation.tsx
    │   ├── HeroSection.tsx
    │   ├── IntroductionSection.tsx
    │   ├── ServicesSection.tsx
    │   ├── ServiceCard.tsx
    │   ├── AboutSection.tsx
    │   ├── StaffSection.tsx
    │   ├── StaffCard.tsx
    │   ├── BookingProcessSection.tsx
    │   ├── BookingStep.tsx
    │   ├── BookingCTASection.tsx
    │   ├── TestimonialsSection.tsx
    │   ├── TestimonialCard.tsx
    │   ├── FAQSection.tsx
    │   ├── FAQItem.tsx
    │   ├── FinalCTASection.tsx
    │   └── HomeFooter.tsx
    │
    ├── data/
    │   └── homepage-content.ts
    │
    ├── hooks/
    │
    └── types/
        └── homepage.types.ts
```

### Component responsibilities

**HomePage.tsx**

Composes the homepage sections in their intended order.

**HomeHeader.tsx**

Handles navigation and the primary booking CTA.

**HeroSection.tsx**

Communicates the business identity and main value proposition.

**ServicesSection.tsx**

Displays available public services.

**ServiceCard.tsx**

Displays an individual service and its relevant booking action.

**StaffSection.tsx**

Displays active, publicly bookable staff members.

**BookingProcessSection.tsx**

Explains the customer booking journey.

**TestimonialsSection.tsx**

Displays approved customer feedback when available.

**FAQSection.tsx**

Presents frequently asked questions.

**FinalCTASection.tsx**

Encourages visitors to begin booking.

**HomeFooter.tsx**

Displays supporting navigation and confirmed business information.

Components should remain small, reusable, and responsible for clearly defined presentation tasks.

---

# 23. Homepage Content Architecture

Static homepage content should be separated from the React presentation components.

Suggested file:

`features/homepage/data/homepage-content.ts`

Potential content groups:

```text
homepage-content.ts
│
├── heroContent
├── introductionContent
├── aboutContent
├── bookingSteps
├── faqItems
├── footerNavigation
└── technology-independent copy
```

Dynamic business information should not be duplicated unnecessarily in static homepage content.

Examples of dynamic information include:

- Service names.
- Service descriptions.
- Service prices.
- Service durations.
- Public staff profiles.
- Staff availability status.

These should be sourced from the approved application data flow.

---

# 24. Data Architecture and Public Boundaries

The homepage is primarily a public presentation layer.

It must not expose private customer information or administrative data.

### Public information

The following information may be displayed when approved for public access:

- Active services.
- Public service descriptions.
- Public prices.
- Estimated service durations.
- Public staff profiles.
- Business contact information.
- Approved testimonials.

### Private information

The homepage must never expose:

- Customer records.
- Customer contact information.
- Appointment histories.
- Private staff schedules.
- Internal staff notes.
- Administrative settings.
- Authentication credentials.

### Data flow

```text
VISITOR
   ↓
REACT HOMEPAGE
   ↓
PUBLIC INFORMATION
   ↓
SERVICE / STAFF DISPLAY
   ↓
BOOKING ROUTE
   ↓
BACKEND VALIDATION
   ↓
FIRESTORE
```

The homepage must not query private Firestore collections.

Any public data access must follow the approved security architecture.

---

# 25. Booking Integration

The homepage is connected to the booking module, but it does not own reservation logic.

### Integration points

| Homepage component | Booking integration     |
| ------------------ | ----------------------- |
| Hero CTA           | Opens booking route     |
| Services section   | Passes selected service |
| Service card       | Opens service booking   |
| Staff section      | Passes preferred staff  |
| Booking CTA        | Opens booking route     |
| Header CTA         | Opens booking route     |

### Example navigation

```text
/services/service-123
        ↓
Book This Service
        ↓
/booking?serviceId=service-123
```

The booking application must validate the selected service and staff member on the backend.

A selected time must be checked again when the customer submits the appointment request.

Frontend availability information is only a representation of the latest available data; it is not a reservation guarantee.

---

# 26. Accessibility Architecture

The homepage must support accessible interaction.

Requirements:

- Use semantic HTML elements.
- Maintain a logical heading hierarchy.
- Provide keyboard navigation.
- Include visible focus states.
- Use accessible button labels.
- Provide meaningful image alternative text.
- Mark decorative images appropriately.
- Maintain sufficient text contrast.
- Ensure mobile navigation is keyboard accessible.
- Make FAQ controls accessible.
- Respect reduced-motion preferences.
- Never rely on animation alone to communicate information.

Interactive elements must be usable without a mouse.

---

# 27. Performance Architecture

The homepage should load quickly and avoid unnecessary dependencies.

### Avoid

- Large autoplay videos.
- Unnecessary third-party scripts.
- Unoptimized images.
- Blocking external resources.
- Excessive animation libraries or effects.
- Unnecessary Firestore reads.
- Loading the authenticated application into the public homepage.

### Prefer

- Reusable React components.
- Optimized image assets.
- Lazy loading for noncritical images.
- CSS transitions where appropriate.
- Lightweight product-independent UI.
- Static content for non-dynamic sections.
- Code splitting where it provides a meaningful benefit.

The public homepage should remain usable even when optional analytics or other noncritical services fail.

---

# 28. SEO Architecture

The homepage should have a meaningful title and description.

Suggested title:

`Cedar Lane Studio | Online Appointment Booking`

Suggested description:

`Explore Cedar Lane Studio's services, choose your preferred staff member, and conveniently book an appointment online.`

### SEO requirements

- Unique page title.
- Meta description.
- Semantic HTML.
- Correct heading hierarchy.
- Descriptive image alt text.
- Descriptive page URLs.
- Social sharing metadata.
- Appropriate canonical URL when the production domain is established.

Avoid keyword stuffing and unsupported business claims.

---

# 29. Analytics Architecture

Public homepage analytics may be introduced when required.

Potential events:

```text
homepage_view
hero_booking_clicked
services_section_viewed
service_selected
staff_selected
booking_cta_clicked
faq_item_opened
footer_booking_clicked
```

Analytics should remain optional.

A failure in analytics must never prevent visitors from accessing the homepage or booking an appointment.

Do not collect unnecessary personal information.

---

# 30. Error Handling

The homepage should not fail because an optional feature is unavailable.

Examples:

### Service information unavailable

```text
SERVICE DATA UNAVAILABLE
          ↓
DISPLAY FRIENDLY MESSAGE
          ↓
PROVIDE RETRY OPTION
```

### Optional images unavailable

```text
IMAGE LOAD FAILURE
        ↓
DISPLAY FALLBACK IMAGE
```

### Analytics unavailable

```text
ANALYTICS FAILURE
        ↓
HOMEPAGE CONTINUES NORMALLY
```

Never expose raw Firebase errors to public visitors.

If services cannot be retrieved, the booking flow must communicate the issue rather than presenting outdated information as current.

---

# 31. Copywriting Rules

Homepage copy should be:

- Clear.
- Human.
- Professional.
- Welcoming.
- Specific.
- Concise.
- Customer-focused.
- Consistent with the actual business.

Avoid:

- Unsupported promises.
- Fake testimonials.
- Invented business achievements.
- Unverified service descriptions.
- Fake discounts.
- Fake availability claims.
- Generic marketing hype.

The homepage should explain what customers can do rather than relying on exaggerated claims.

---

# 32. V1 Scope

The first homepage release should include:

```text
[ ] Public homepage route
[ ] Header and navigation
[ ] Mobile navigation
[ ] Hero section
[ ] Business introduction
[ ] Services section
[ ] Service cards
[ ] About section
[ ] Staff section
[ ] Booking process section
[ ] Booking CTA
[ ] FAQ section
[ ] Final CTA
[ ] Footer
[ ] Responsive layouts
[ ] Basic SEO
[ ] Accessibility
[ ] Booking route integration
```

Testimonials should be included only when genuine approved content is available.

---

# 33. V2 Scope

Potential improvements:

```text
[ ] Advanced service filtering
[ ] Enhanced service detail previews
[ ] Interactive booking walkthrough
[ ] More detailed staff profiles
[ ] Richer business gallery
[ ] Additional homepage transitions
[ ] Expanded FAQ functionality
```

These features should only be introduced when they support a real product requirement.

---

# 34. Homepage State Model

The homepage is primarily a public, read-oriented experience.

```text
INITIAL PAGE LOAD
       ↓
DISPLAY HOMEPAGE
       ↓
VISITOR INTERACTION
       ↓
       ├── NAVIGATION
       ├── SERVICE SELECTION
       ├── FAQ INTERACTION
       └── BOOKING CTA
                  ↓
             BOOKING ROUTE
```

The homepage should not require a complicated application state model.

Booking state belongs to the booking feature.

---

# 35. Security Considerations

The public homepage must respect the application's security architecture.

Requirements:

- Never expose Firebase Admin credentials.
- Never expose private environment variables.
- Never expose customer information.
- Never trust frontend-provided service or staff identifiers without backend validation.
- Do not allow public visitors to modify business records.
- Do not expose internal staff schedules.
- Ensure privileged operations remain behind authenticated backend functions.

Firebase Admin SDK operations must validate identity and authorization explicitly because Admin SDK access bypasses Firestore Security Rules.

---

# 36. Implementation Order

The homepage should be implemented incrementally.

```text
1. Create homepage feature folder
             ↓
2. Configure homepage route
             ↓
3. Build public homepage shell
             ↓
4. Implement header and navigation
             ↓
5. Implement hero section
             ↓
6. Implement introduction section
             ↓
7. Implement services section
             ↓
8. Implement service cards
             ↓
9. Implement about section
             ↓
10. Implement staff section
             ↓
11. Implement booking process
             ↓
12. Integrate booking CTAs
             ↓
13. Implement FAQ
             ↓
14. Implement final CTA
             ↓
15. Implement footer
             ↓
16. Complete responsive layouts
             ↓
17. Accessibility review
             ↓
18. Performance review
             ↓
19. SEO review
             ↓
20. Browser testing
```

Each stage should be reviewed before moving to the next.

---

# 37. Testing Strategy

The homepage should be tested across the following areas.

### Navigation

- Homepage loads correctly.
- Navigation links work.
- Mobile menu opens and closes.
- Booking CTA navigates correctly.

### Services

- Available services display correctly.
- Service details are accurate.
- Missing service data is handled gracefully.
- Service selection passes the correct identifier.

### Staff

- Only publicly bookable staff are displayed.
- Staff selection passes the correct identifier.
- Missing profile images have a fallback.

### Booking integration

- Booking CTA opens the correct route.
- Selected service is carried into the booking flow.
- Selected staff preference is carried into the booking flow.
- The booking backend remains responsible for availability validation.

### Responsive behaviour

- Desktop layout works.
- Tablet layout works.
- Mobile layout works.
- No horizontal overflow occurs.

### Accessibility

- Keyboard navigation works.
- Focus states are visible.
- Buttons have accessible labels.
- Motion preferences are respected.

---

# 38. Definition of Done

The homepage is considered complete when:

1. The public homepage route works.
2. The business identity is clearly communicated.
3. Visitors can understand the available services.
4. Service information is accurate.
5. Public staff information is displayed correctly.
6. The booking process is clearly explained.
7. Booking CTAs navigate to the correct workflow.
8. Private customer and admin information is not exposed.
9. Desktop, tablet and mobile layouts work.
10. Accessibility requirements are satisfied.
11. The homepage does not depend on unnecessary backend requests.
12. The page handles optional service failures gracefully.
13. Basic SEO metadata is configured.
14. Browser testing has been completed.

Only verified functionality should be marked as complete.

---

# 39. Relationship to the Main Project Documents

```text
ProjectOverview.md
        ↓
Defines WHAT we are building

context.md
        ↓
Defines HOW we are allowed to build it

UI_UX_PAGE_ARCHITECTURE.md
        ↓
Defines the overall application UI/UX

HOMEPAGE_UI_UX_ARCHITECTURE.md
        ↓
Defines the public homepage experience
```

The homepage architecture must remain consistent with the approved Cedar Lane Studio project requirements.

It must not introduce functionality outside the approved product scope.

---

# 40. Final Design Principle

The homepage should make it easy for a customer to understand the business and take the next step.

```text
DISCOVER CEDAR LANE STUDIO
          ↓
UNDERSTAND THE SERVICES
          ↓
EXPLORE STAFF
          ↓
UNDERSTAND THE BOOKING PROCESS
          ↓
SELECT A SERVICE
          ↓
START BOOKING
          ↓
BACKEND VALIDATES THE REQUEST
          ↓
APPOINTMENT CONFIRMED
```

**The homepage introduces the experience. The booking system delivers it.**

That separation should guide every design and implementation decision.
