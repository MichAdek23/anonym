declare global {
  namespace NodeJS {
    interface ProcessEnv {
      /** Address of the server. The website can leave it out and use its own. */
      EXPO_PUBLIC_API_URL?: string;
    }
  }
}

export {};
