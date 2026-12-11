import { faker } from "@faker-js/faker";
import {
  ColumnErrors,
  Field,
  MockApiDraft,
  SampleValue,
} from "@/components/types";

export const SAMPLE_RECORD_COUNT = 20;
export const MAX_COLUMNS = 20;

const makeSample = (type: string): SampleValue => {
  if (type === "boolean") return faker.datatype.boolean();
  if (type === "number") return Number(faker.finance.amount());
  if (type === "string") return faker.person.fullName();
  return null;
};

/** One value per sample record, all null when there is no datatype. */
export const makeSamples = (type: string): SampleValue[] =>
  Array.from({ length: SAMPLE_RECORD_COUNT }, () => makeSample(type));

/** "First Name" and "firstName" both give "first_name". The service derives
 * keys the same way, so a change here needs the same change there. */
export const titleToKey = (title: string): string =>
  title
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .join("_")
    .toLowerCase();

const titleError = (title: string, allKeys: string[]): string | undefined => {
  if (!title.trim()) return "Enter a title.";
  const key = titleToKey(title);
  if (!key) return "Use at least one letter (A-Z) or digit.";
  if (key === "id") {
    return 'Every record already has an "id". Use another title.';
  }
  if (allKeys.filter((other) => other === key).length > 1) {
    return `Another column also becomes "${key}". Use another title.`;
  }
};

/** What is wrong with each column, in the same order. Empty when valid. */
export const validateColumns = (fields: Field[]): ColumnErrors[] => {
  const keys = fields.map((field) => titleToKey(field.name));
  return fields.map((field) => ({
    name: titleError(field.name, keys),
    type: field.type ? undefined : "Choose a datatype.",
  }));
};

/** The first unused "Column N", counting from the new column's position. */
export const newColumnTitle = (fields: Field[]): string => {
  const keys = fields.map((field) => titleToKey(field.name));
  let number = fields.length + 1;
  while (keys.includes(`column_${number}`)) number++;
  return `Column ${number}`;
};

/** Only for columns that validateColumns found nothing wrong with. */
export const toMockApiDraft = (fields: Field[]): MockApiDraft => ({
  columns: fields.map(({ name, type }) => ({ title: name.trim(), type })),
  records: Array.from({ length: SAMPLE_RECORD_COUNT }, (_, i) =>
    Object.fromEntries(
      fields.map((field) => [titleToKey(field.name), field.samples[i]])
    )
  ),
});
