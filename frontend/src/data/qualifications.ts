export type VerificationStatus =
  | "verified"
  | "document-provided"
  | "unverified";

export interface Qualification {
  id: string;
  title: string;
  category: "education" | "language" | "professional" | "other";
  issuer: string;
  level: string;
  date: string | null;
  description: string;
  credentialId: string | null;
  certificateUrl: string | null;
  verificationUrl: string | null;
  officialUrl: string | null;
  verificationStatus: VerificationStatus;
  skills: string[];
  imageUrl: string | null;
  logoUrl: string | null;
  grade: string | null;
  googleDriveFileId: string | null;
}

export const qualifications: Qualification[] = [
  {
    id: "cambridge-b1",
    title: "Cambridge English B1",
    category: "language",
    issuer: "Cambridge English",
    level: "B1 – Preliminary (PET)",
    date: "06.01.2020",
    description:
      "Englischqualifikation auf dem Niveau B1 des Gemeinsamen Europäischen Referenzrahmens für Sprachen (GER). Nachweis grundlegender Englischkenntnisse in den Bereichen Lesen, Schreiben, Hören und Sprechen.",
    credentialId: null,
    certificateUrl: null,
    verificationUrl:
      "https://www.cambridgeenglish.org/educators-organisations/accept-verify-exams/higher-education-institutions/verify-results-online/",
    officialUrl:
      "https://www.cambridgeenglish.org/educators-organisations/accept-verify-exams/employers/verify-results-online/",
    verificationStatus: "verified",
    skills: [
      "Englisch",
      "Leseverständnis",
      "Schreiben",
      "Hörverständnis",
      "Mündliche Kommunikation",
    ],
    imageUrl: new URL(
      "../assets/qualifications/certificat/PET-Certificate.jpg",
      import.meta.url,
    ).href,
    logoUrl: new URL(
      "../assets/qualifications/logo/cambridge.png",
      import.meta.url,
    ).href,
    grade: "Grade A: Pass with Merit",
    googleDriveFileId: "1M66CiY7z7wFURhuRb2U9AV4FqcFXQgWY",
  },

  {
    id: "informatiker-efz",
    title: "Informatiker EFZ",
    category: "education",
    issuer: "Mittelschul- und Berufsbildungsamt des Kantons Bern",
    level: "Eidgenössisches Fähigkeitszeugnis (EFZ)",
    date: "07.01.2024",
    description:
      "Abgeschlossene berufliche Grundbildung als Informatiker EFZ mit Schwerpunkt Betriebsinformatik. Vermittelt Kompetenzen in Softwareentwicklung, Systemtechnik, IT-Infrastruktur, Support und Betrieb von IT-Systemen.",
    credentialId: null,
    certificateUrl: null,
    verificationUrl: "",
    officialUrl: "https://www.berufsbildung.ch/",
    verificationStatus: "verified",
    skills: [
      "Softwareentwicklung",
      "Systemtechnik",
      "IT-Infrastruktur",
      "IT-Support",
      "Netzwerkadministration",
      "Systemadministration",
      "Datenbanken",
      "Projektarbeit",
      "Fehleranalyse und Troubleshooting",
    ],
    imageUrl: new URL(
      "../assets/qualifications/certificat/faehigkeitszeugnis.webp",
      import.meta.url,
    ).href,
    logoUrl: new URL(
      "../assets/qualifications/logo/switzerland.webp",
      import.meta.url,
    ).href,
    grade: "5.1 / 6",
    googleDriveFileId: "1-v6QVHYfI-_ueghWAhp8iHJV9OYzzeJG",
  },

  {
    id: "berufsmaturitaet",
    title: "Berufsmaturitätszeugnis",
    category: "education",
    issuer: "Mittelschul- und Berufsbildungsamt des Kantons Bern",
    level: "Berufsmaturität",
    date: "07.04.2024",
    description:
      "Abgeschlossene Berufsmaturität als Ergänzung zur beruflichen Grundbildung. Vertiefte Allgemeinbildung mit Kompetenzen in Sprachen, Mathematik, Naturwissenschaften, Wirtschaft und Gesellschaft.",
    credentialId: null,
    certificateUrl: null,
    verificationUrl: null,
    officialUrl: "https://www.berufsbildung.ch/",
    verificationStatus: "verified",
    skills: [
      "Wirtschaft",
      "Mathematik",
      "Deutsch",
      "Englisch",
      "Französisch",
      "Naturwissenschaften",
      "Analytisches Denken",
      "Wissenschaftliches Arbeiten",
    ],
    imageUrl: new URL(
      "../assets/qualifications/certificat/Berufsmaturitaetszeugnis.webp",
      import.meta.url,
    ).href,
    logoUrl: new URL(
      "../assets/qualifications/logo/switzerland.webp",
      import.meta.url,
    ).href,
    grade: "4.9 / 6",
    googleDriveFileId: "1fIXlDLbE-Mt-UbyPB5SRMPEaYSZNKaSI",
  },

  {
    id: "ireb-foundation-level",
    title: "IREB Certified Professional for Requirements Engineering",
    category: "professional",
    issuer: "Swiss Association for Quality (SAQ)",
    level: "Foundation Level (CPRE-FL)",
    date: "01.29.2026",
    description:
      "Internationale Zertifizierung im Requirements Engineering. Vermittelt grundlegende Methoden und Techniken zur systematischen Ermittlung, Dokumentation, Validierung und Verwaltung von Anforderungen in Software- und Systementwicklungsprojekten.",
    credentialId: null,
    certificateUrl: null,
    verificationUrl: null,
    officialUrl: "https://cpre.ireb.org/de/process/level-1",
    verificationStatus: "verified",
    skills: [
      "Requirements Engineering",
      "Anforderungsermittlung",
      "Anforderungsdokumentation",
      "Anforderungsvalidierung",
      "Anforderungsmanagement",
      "Stakeholder-Analyse",
      "Modellierung von Anforderungen",
      "Softwareentwicklung",
      "Projektmanagement",
    ],
    imageUrl: new URL(
      "../assets/qualifications/certificat/ireb.png",
      import.meta.url,
    ).href,
    logoUrl: new URL("../assets/qualifications/logo/IREB.webp", import.meta.url)
      .href,
    grade: "74.58% / 100%",
    googleDriveFileId: "1Fb77JctAQIBZ8YkA9wctBp7vH9yTY2CN",
  },
];
