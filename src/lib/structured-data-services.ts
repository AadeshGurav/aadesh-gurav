import { content } from "@/content";
import type { FaqEntry, ServiceArea, ServiceOffering } from "@/content";

export function normalizeBaseUrl(siteUrl: string): string {
  return siteUrl.endsWith("/") ? siteUrl : `${siteUrl}/`;
}

export function resolveSiteHref(baseUrl: string, pathOrHash: string): string {
  return new URL(pathOrHash.replace(/^\//, ""), baseUrl).href;
}

const COUNTRY_NAMES: Record<string, string> = { IN: "India" };

export function buildAreaServedNodes(areas: ServiceArea[]) {
  return areas.map((entry) => {
    const area = { ...entry, country: entry.country && (COUNTRY_NAMES[entry.country] ?? entry.country) };
    if (area.type === "City") {
      return {
        "@type": "City",
        name: area.name,
        ...(area.region || area.country
          ? {
              containedInPlace: {
                "@type": "State",
                name: area.region ?? "Maharashtra",
                ...(area.country
                  ? { containedInPlace: { "@type": "Country", name: area.country } }
                  : {}),
              },
            }
          : {}),
      };
    }
    if (area.type === "State" || area.type === "Region") {
      return {
        "@type": "AdministrativeArea",
        name: area.name,
        ...(area.country
          ? { containedInPlace: { "@type": "Country", name: area.country } }
          : {}),
      };
    }
    if (area.type === "Country") {
      return { "@type": "Country", name: area.name };
    }
    return {
      "@type": "Place",
      name: area.name,
      description: area.description,
    };
  });
}

export function buildServiceOffer(
  baseUrl: string,
  personId: string,
  service: ServiceOffering,
  areaServed: ReturnType<typeof buildAreaServedNodes>,
) {
  const serviceUrl = resolveSiteHref(baseUrl, service.url);
  return {
    "@type": "Offer",
    "@id": `${serviceUrl}-offer`,
    url: serviceUrl,
    itemOffered: {
      "@type": "Service",
      "@id": serviceUrl,
      name: service.title,
      serviceType: service.category,
      description: service.summary,
      url: serviceUrl,
      provider: { "@id": personId },
      areaServed,
      audience: {
        "@type": "Audience",
        audienceType: service.idealFor,
      },
    },
  };
}

export function buildProfessionalServiceNode(
  baseUrl: string,
  personId: string,
  alternateNames: string[],
  address: Record<string, string>,
) {
  const { profile, contact, services, serviceAreas } = content;
  const servicesPageUrl = resolveSiteHref(baseUrl, "/services/");
  const bookPageUrl = resolveSiteHref(baseUrl, "/book/");
  const areaServed = buildAreaServedNodes(serviceAreas);
  const offers = services.map((service) =>
    buildServiceOffer(baseUrl, personId, service, areaServed),
  );

  return {
    professionalService: {
      "@type": "ProfessionalService",
      "@id": `${baseUrl}#service`,
      name: `${profile.name} — Applied AI, Python Backend & Consulting`,
      alternateName: alternateNames.map(
        (alias) => `${alias} — Applied AI & Python Backend Engineering`,
      ),
      description:
        "Applied AI engineering, multimodal LLM pipelines, RAG workflows, Python/distributed backend engineering, and architecture consulting by Aadesh Gurav (Adesh Gurav) from Ratnagiri / Mumbai, India (Remote-Ready).",
      url: servicesPageUrl,
      image: `${baseUrl}og-image.png`,
      founder: { "@id": personId },
      provider: { "@id": personId },
      address,
      geo: {
        "@type": "GeoCoordinates",
        latitude: 16.9902,
        longitude: 73.312,
      },
      areaServed,
      serviceType: services.map((service) => service.title),
      contactPoint: [
        {
          "@type": "ContactPoint",
          contactType: "hiring and consulting inquiries",
          url: `${baseUrl}#contact`,
          availableLanguage: ["English", "Hindi", "Marathi"],
          areaServed: ["IN", "Worldwide"],
        },
        {
          "@type": "ContactPoint",
          contactType: "discovery call scheduling",
          url: bookPageUrl,
          availableLanguage: ["English", "Hindi", "Marathi"],
          areaServed: ["IN", "Worldwide"],
        },
      ],
      potentialAction: {
        "@type": "ScheduleAction",
        name: "Book a discovery call",
        target: contact.calendlyUrl
          ? [bookPageUrl, contact.calendlyUrl]
          : [bookPageUrl],
      },
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        "@id": `${baseUrl}#service-catalog`,
        name: "Applied AI, Python Backend & Architecture Consulting Services",
        itemListElement: offers,
      },
    },
    offerRefs: offers.map((offer) => ({ "@id": offer["@id"] })),
  };
}

export function buildFaqEntities(
  faqs: FaqEntry[],
  page: string,
) {
  return faqs
    .filter((entry) => !entry.scope || entry.scope === "all" || entry.scope === page)
    .map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: entry.answer,
      },
    }));
}
