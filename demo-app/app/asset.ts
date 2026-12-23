/**
 * The URL of a file the site serves as it is (demo-app/public), under whatever
 * path the site is built for.
 */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;
