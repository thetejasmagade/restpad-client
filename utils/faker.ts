import type { Faker } from "@faker-js/faker";

// Faker is most of the API Builder's JavaScript (about 150 kB gzipped), and
// nothing needs it until a datatype is chosen. It loads in its own chunk.
let loaded: Faker | null = null;
let loading: Promise<Faker> | null = null;

/** Starts loading Faker, once. */
export const loadFaker = (): Promise<Faker> =>
  (loading ??= import("@faker-js/faker").then(({ faker }) => (loaded = faker)));

/** Faker if it has loaded, so callers can fill samples without waiting. */
export const loadedFaker = (): Faker | null => loaded;
