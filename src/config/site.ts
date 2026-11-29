export interface SiteConfig {
  readonly name: string;
  readonly tagline: string;
  readonly description: string;
  readonly url: string;
  readonly github: {
    readonly username: string;
    readonly profileUrl: string;
    readonly repoUrl: string;
  };
}

export const siteConfig = {
  name: 'ThetHtwe Tools',
  tagline: 'Privacy-first developer tools that run entirely in your browser.',
  description:
    'A growing collection of fast, focused developer utilities. 100% client-side — no tracking, no accounts, nothing uploaded.',
  url: 'https://thethtwe-dev.github.io',
  github: {
    username: 'thethtwe-dev',
    profileUrl: 'https://github.com/thethtwe-dev',
    repoUrl: 'https://github.com/thethtwe-dev/thethtwe-dev.github.io',
  },
} as const satisfies SiteConfig;
