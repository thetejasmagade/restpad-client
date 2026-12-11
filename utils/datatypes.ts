// Only the type: Faker itself is large, so utils/faker.ts loads it on demand.
import type { Faker } from "@faker-js/faker";
import type { SampleValue } from "@/components/types";

/** The types the service stores and checks. Every datatype is one of them. */
export type BaseType = "string" | "number" | "boolean";

export interface Datatype {
  /** Stable id, kept in the builder's state. */
  id: string;
  /** What the dropdown shows. */
  label: string;
  group: string;
  type: BaseType;
  /** One sample value. Kept short: the service accepts 100 KB per request,
   * and a Mock API starts with up to 20 columns of 20 records. */
  sample(faker: Faker): SampleValue;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);
const round = (value: number, digits: number) => Number(value.toFixed(digits));

export const DATATYPES: Datatype[] = [
  // The service's own types, for anything the others don't cover.
  { id: "string", label: "String", group: "Basic", type: "string", sample: (faker) => faker.lorem.words({ min: 1, max: 3 }) },
  { id: "number", label: "Number", group: "Basic", type: "number", sample: (faker) => Number(faker.finance.amount()) },
  { id: "integer", label: "Integer", group: "Basic", type: "number", sample: (faker) => faker.number.int({ max: 1000 }) },
  { id: "boolean", label: "Boolean", group: "Basic", type: "boolean", sample: (faker) => faker.datatype.boolean() },

  { id: "full_name", label: "Full name", group: "Person", type: "string", sample: (faker) => faker.person.fullName() },
  { id: "first_name", label: "First name", group: "Person", type: "string", sample: (faker) => faker.person.firstName() },
  { id: "last_name", label: "Last name", group: "Person", type: "string", sample: (faker) => faker.person.lastName() },
  { id: "email", label: "Email", group: "Person", type: "string", sample: (faker) => faker.internet.email().toLowerCase() },
  { id: "phone", label: "Phone", group: "Person", type: "string", sample: (faker) => faker.phone.number({ style: "international" }) },
  { id: "username", label: "Username", group: "Person", type: "string", sample: (faker) => faker.internet.username() },
  { id: "age", label: "Age", group: "Person", type: "number", sample: (faker) => faker.number.int({ min: 18, max: 90 }) },
  { id: "birthdate", label: "Date of birth", group: "Person", type: "string", sample: (faker) => isoDate(faker.date.birthdate()) },
  { id: "sex", label: "Sex", group: "Person", type: "string", sample: (faker) => faker.person.sex() },
  { id: "job_title", label: "Job title", group: "Person", type: "string", sample: (faker) => faker.person.jobTitle() },
  { id: "avatar", label: "Avatar URL", group: "Person", type: "string", sample: (faker) => faker.image.avatar() },
  { id: "bio", label: "Bio", group: "Person", type: "string", sample: (faker) => faker.person.bio() },

  { id: "street_address", label: "Street address", group: "Location", type: "string", sample: (faker) => faker.location.streetAddress() },
  { id: "city", label: "City", group: "Location", type: "string", sample: (faker) => faker.location.city() },
  { id: "state", label: "State", group: "Location", type: "string", sample: (faker) => faker.location.state() },
  { id: "country", label: "Country", group: "Location", type: "string", sample: (faker) => faker.location.country() },
  { id: "country_code", label: "Country code", group: "Location", type: "string", sample: (faker) => faker.location.countryCode() },
  { id: "zip_code", label: "ZIP code", group: "Location", type: "string", sample: (faker) => faker.location.zipCode() },
  { id: "latitude", label: "Latitude", group: "Location", type: "number", sample: (faker) => faker.location.latitude({ precision: 6 }) },
  { id: "longitude", label: "Longitude", group: "Location", type: "number", sample: (faker) => faker.location.longitude({ precision: 6 }) },
  { id: "time_zone", label: "Time zone", group: "Location", type: "string", sample: (faker) => faker.location.timeZone() },

  { id: "company", label: "Company", group: "Business", type: "string", sample: (faker) => faker.company.name() },
  { id: "department", label: "Department", group: "Business", type: "string", sample: (faker) => faker.commerce.department() },
  { id: "product", label: "Product", group: "Business", type: "string", sample: (faker) => faker.commerce.productName() },
  { id: "price", label: "Price", group: "Business", type: "number", sample: (faker) => Number(faker.commerce.price()) },
  { id: "currency", label: "Currency code", group: "Business", type: "string", sample: (faker) => faker.finance.currencyCode() },
  { id: "quantity", label: "Quantity", group: "Business", type: "number", sample: (faker) => faker.number.int({ min: 1, max: 100 }) },
  { id: "rating", label: "Rating (1-5)", group: "Business", type: "number", sample: (faker) => round(faker.number.float({ min: 1, max: 5 }), 1) },
  { id: "in_stock", label: "In stock", group: "Business", type: "boolean", sample: (faker) => faker.datatype.boolean({ probability: 0.8 }) },

  { id: "uuid", label: "UUID", group: "Internet", type: "string", sample: (faker) => faker.string.uuid() },
  { id: "url", label: "URL", group: "Internet", type: "string", sample: (faker) => faker.internet.url() },
  { id: "domain", label: "Domain", group: "Internet", type: "string", sample: (faker) => faker.internet.domainName() },
  { id: "ipv4", label: "IP address", group: "Internet", type: "string", sample: (faker) => faker.internet.ipv4() },
  { id: "color", label: "Color (hex)", group: "Internet", type: "string", sample: (faker) => faker.color.rgb() },
  { id: "image_url", label: "Image URL", group: "Internet", type: "string", sample: (faker) => faker.image.url({ width: 640, height: 480 }) },

  { id: "date", label: "Date", group: "Date & time", type: "string", sample: (faker) => isoDate(faker.date.past()) },
  { id: "datetime", label: "Date and time", group: "Date & time", type: "string", sample: (faker) => faker.date.recent({ days: 30 }).toISOString() },
  { id: "future_date", label: "Future date", group: "Date & time", type: "string", sample: (faker) => isoDate(faker.date.soon({ days: 90 })) },
  { id: "timestamp", label: "Unix timestamp", group: "Date & time", type: "number", sample: (faker) => Math.floor(faker.date.recent({ days: 365 }).getTime() / 1000) },

  { id: "word", label: "Word", group: "Text", type: "string", sample: (faker) => faker.lorem.word() },
  { id: "title", label: "Title", group: "Text", type: "string", sample: (faker) => faker.lorem.sentence({ min: 3, max: 6 }).replace(/\.$/, "") },
  { id: "sentence", label: "Sentence", group: "Text", type: "string", sample: (faker) => faker.lorem.sentence() },
  { id: "slug", label: "Slug", group: "Text", type: "string", sample: (faker) => faker.lorem.slug(3) },
];

export const DATATYPE_GROUPS = Array.from(new Set(DATATYPES.map(({ group }) => group)));

export const findDatatype = (id: string): Datatype | undefined =>
  DATATYPES.find((datatype) => datatype.id === id);
