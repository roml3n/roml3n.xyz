# Waya: source material for the merged case study

The Waya work used to be two case studies: `/work/waya-ssn` (banking without an SSN, mobile app) and `/work/waya-business` (business banking, web app). They are now one mobile-app case study at `/work/waya`, currently in the "coming soon" state.

This is the copy from both old pages, kept as raw material for the full write-up. The full page source, with images and components, is in git at commit `4faca49`:

```bash
git show 4faca49:"app/(pages)/work/waya-ssn/page.tsx"
git show 4faca49:"app/(pages)/work/waya-business/page.tsx"
```

Images are still in `public/images/work/waya-ssn/` and `public/images/work/waya-business/`.

---

## Old page 1: Designing U.S. banking for people without an SSN (Q1 2024)

In Q1 2024, during a design sprint at Waya, I worked on a feature aimed at one clear goal: helping new Americans and immigrants access financial services without a Social Security Number.

For many, arriving in the U.S. means starting over — no credit history, no established records, and often, no SSN. Traditional banks treat that as a hard stop. We saw it as a design problem worth solving, and our challenge was to rethink onboarding in a way that maintained compliance and security while expanding access.

Most banks require an SSN to open an account, locking new Americans and immigrants out of saving, investing, or receiving payments securely — pushing them toward expensive, limited alternatives.

### Solution

I designed a flexible onboarding flow that accepts alternative forms of ID, backed by robust encryption and clear security messaging to build trust from the first interaction.

### Results

Incorporated regulatory requirements, including the W-8BEN form, into the flow without making it feel intimidating , balancing compliance with accessibility and expanding who could realistically open an account What are users actually experiencing?

I conducted three interviews with stakeholders aged 25–45 to understand what this barrier felt like in real life.

My focus going in was:

What surfaced was deeper than just paperwork.

What the research revealed The feedback collected from the research phase brought to light a few key findings.

Defining the core problem New Americans and immigrants struggle to access financial services because onboarding systems are built around SSN-based verification.

At the same time, users are understandably wary about sharing personal information without clear safeguards.

We needed to create an onboarding experience that expanded access, preserved security, and built trust from the first interaction.

Goal: Simplify onboarding so users can open an account without an SSN and start saving, sending, and spending as quickly as possible.

How might we design for access and trust?

How might we simplify the account opening process for users who lack traditional documentation?

Develop a flexible account opening process that accepts alternative forms of identification, such as international passports, driver's licenses, or government-issued IDs from the user's home country How might we ensure the security and privacy of users' personal information while facilitating the account verification process, instilling trust and confidence in our platform?

Implement robust encryption protocols to safeguard users' personal information during the account verification process.

Provide clear and transparent communication to users regarding the security measures in place, reassuring them of the platform's commitment to protecting their privacy.

How might we design a user-friendly and intuitive digital flow that accommodates varying levels of digital literacy, ensuring accessibility and ease of use for all users?

Design an intuitive interface with clear navigation and visual cues to guide users through the account opening process step by step.

Offer interactive tutorials, tooltips, and help sections within the platform to provide assistance and guidance to users.

Looking back...

What went well A genuinely user-centered approach grounded in real interviews shaped the direction of the feature.

We successfully incorporated regulatory requirements, including the W-8BEN form, into the flow without making it feel intimidating.

The solution balanced compliance with accessibility, expanding who could realistically open an account.

What was challenging Integrating advanced verification methods introduced technical complexity, which slowed development.

The sprint timeline was tight, limiting deeper exploration and iteration in certain areas.

If given more time, I would have tested additional variations of the onboarding flow to further simplify edge cases.

This challenge wasn’t short of lessons User-centric design 🔑 Prioritizing a user-centric design approach is crucial for developing solutions that effectively address the needs and challenges of the target audience. By empathizing with users and understanding their unique circumstances, we can create more impactful and inclusive products.

Regulatory compliance 💯 Compliance with legal and regulatory requirements is essential, particularly in highly regulated industries such as fintech.

Prioritizing compliance from the start of the project ensures that innovative solutions are developed within the boundaries of applicable laws and regulations.

Innovation 🤝 Collaboration Innovation thrives on cross-functional collaboration and diverse perspectives. By fostering collaboration between design, engineering, compliance, and other teams, we can leverage a wide range of expertise to develop innovative solutions.

---

## Old page 2: Empowering immigrant founders to bank, build, and grow (07.2023, web app)

Waya, a US-based neobank focused on financial inclusion for new Americans and immigrants, was seeing a growing number of immigrant-owned businesses need their financial needs met — especially with the increasing documentation hell that is business bank account creation.

I was brought in to lead the design of the end-to-end experience: from account creation and setup, to ordering a virtual or physical debit card, to making the first deposit.

          description: ( <> Immigrant-owned businesses faced{" "} <strong className="font-semibold">

Immigrant-owned businesses faced documentation hell just to open a business account , with no clear path from account creation to ordering a card to making a first deposit.

### Solution

I designed the end-to-end account experience — onboarding, virtual and physical Mastercard™ debit cards, team member card assignment with spending limits, and deposits and transfers, all built around keeping the process frictionless

### Results

Shipped a complete business banking experience — account setup, cards, team management, and transfers — giving Waya a product ready to onboard immigrant-owned businesses at scale.
