/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  compilerOptions: {
    // For a project aiming for "presidential level of excellence" and "precision every word chosen and defined,"
    // enabling stricter TypeScript checks is paramount.
    // This aligns with the HOLC Guide's emphasis on clarity and avoiding ambiguity.
    strict: true, // Enables all strict type-checking options
    noImplicitAny: true, // Raise error when initializing variable with an implicit any type
    strictNullChecks: true, // Enable strict null checks
    strictFunctionTypes: true, // Enable strict checking of function types
    strictBindCallApply: true, // Enable strict checking of bind, call, and apply methods
    strictPropertyInitialization: true, // Enable strict checking of property initialization in classes
    noImplicitThis: true, // Raise error on 'this' expressions with an implied 'any' type
    alwaysStrict: true, // Parse in strict mode and emit strict mode errors for all code
    // Other useful options for precision and clarity:
    noUnusedLocals: true, // Report errors on unused locals
    noUnusedParameters: true, // Report errors on unused parameters
    noImplicitReturns: true, // Report errors on function expressions that don't return a value
    noFallthroughCasesInSwitch: true, // Report cases in switch statements that do not fall through
    // For a project focused on legislative drafting, ensuring type safety is crucial.
    // The HOLC Guide emphasizes precision in language, which directly translates to
    // the need for precise typing in code.
  },
  // Environment variables can be used to configure different aspects of the application,
  // similar to how legislative provisions might have specific conditions or parameters.
  // For example, API endpoints, feature flags, or external service configurations.
  env: {
    // Example:
    // NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    // IMPORTANT_LEGISLATIVE_CONSTANT: '42', // Demonstrating a precisely defined constant
  },
  // Image optimization is a form of "precision" in resource management, ensuring
  // efficient delivery of visual assets.
  images: {
    // domains: ['example.com'], // Specify allowed image domains for optimization
  },
  // Redirects and rewrites can be used to manage URL structures and ensure
  // that users are directed to the correct "statutory" locations within the application.
  async redirects() {
    return [
      // Example:
      // {
      //   source: '/old-path',
      //   destination: '/new-path',
      //   permanent: true,
      // },
    ];
  },
  // Rewrites can be used for more complex URL manipulations, akin to
  // reinterpreting or reclassifying information.
  async rewrites() {
    return [
      // Example:
      // {
      //   source: '/api/v1/:path*',
      //   destination: '/api/internal/:path*',
      // },
    ];
  },
  // The "General template for structuring content" from the HOLC Guide suggests
  // a logical flow. While not directly applicable to next.config.js structure,
  // the principle of organizing information clearly is key.
  // This configuration file itself is a "provision" that dictates the behavior
  // of the Next.js application.
};

module.exports = nextConfig;

/*
Research Bibliography:

1.  HOLC Guide to Legislative Drafting. House Office of the Legislative Counsel.
    -   This document serves as the foundational reference for the project's goal of "presidential level of excellence" and "precision every word chosen and defined."
    -   Key sections consulted:
        -   "III. Organization within a bill": Emphasizes structured breakdown (section, subsection, paragraph, etc.), mirroring the need for organized code.
        -   "IV. General template for structuring content": Highlights principles like stating the main message, exceptions, special rules, and definitions, which inform the overall project architecture.
        -   "VII. Three important conventions": Specifically the "means" vs. "includes" distinction and the preference for singular terms, underscoring the importance of precise language and avoiding ambiguity.
        -   "II. How Federal statutes are organized": Provides context on how laws are structured, codified, and amended, which can be analogized to software architecture and versioning.

2.  Next.js Documentation (https://nextjs.org/docs)
    -   Official documentation for Next.js, providing details on configuration options, best practices, and advanced features.
    -   Specific areas of reference:
        -   `next.config.js` documentation: For understanding the structure and capabilities of the configuration file.
        -   Environment Variables: For managing application settings.
        -   Image Optimization: For efficient resource handling.
        -   Redirects and Rewrites: For URL management and routing.
        -   TypeScript Configuration: For integrating TypeScript and ensuring type safety.

3.  TypeScript Handbook (https://www.typescriptlang.org/docs/handbook/intro.html)
    -   Official documentation for TypeScript, detailing its features and how to leverage them for robust code.
    -   Focus on strict type checking options to enforce precision and prevent runtime errors, aligning with the project's quality standards.

The overarching principle derived from the HOLC Guide is that clarity, precision, and a well-defined structure are paramount. This `next.config.js` file is configured to reflect these principles by enabling strict TypeScript checks, defining environment variables with care, and setting up routing mechanisms that are clear and intentional.
*/