import { Inter } from 'next/font/google';
import Head from 'next/head';
import Image from 'next/image';
import { useState } from 'react';

const inter = Inter({ subsets: ['latin'] });

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    // TODO: Implement actual search logic
    console.log('Searching for:', searchQuery);
    alert(`Searching for "${searchQuery}"... (Functionality not yet implemented)`);
  };

  return (
    <>
      <Head>
        <title>Presidential Statue Research</title>
        <meta
          name="description"
          content="Research every single statue and make it presidential level of excellence where its all precision every word chosen and defined."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <main className={`${inter.className} flex min-h-screen flex-col items-center justify-between p-24`}>
        <div className="z-10 w-full max-w-5xl items-center justify-between font-mono text-sm lg:flex">
          <div className="fixed left-0 top-0 flex w-full justify-center border-b border-gray-300 bg-gradient-to-b from-zinc-200 pb-6 pt-8 backdrop-blur-2xl dark:border-neutral-800 dark:bg-zinc-800/30 dark:from-inherit lg:static lg:w-auto lg:rounded-xl lg:border lg:bg-gray-200 lg:p-4 lg:dark:bg-zinc-800/30">
            <Image
              className="relative dark:drop-shadow-[0_5px_3px_rgba(0,0,0,0.1)]"
              src="/next.svg"
              alt="Next.js Logo"
              width={180}
              height={37}
              priority
            />
          </div>
          <div className="fixed bottom-0 left-0 flex h-48 w-full items-end justify-center bg-gradient-to-b from-white via-white to-transparent dark:from-black dark:via-black lg:static lg:h-auto lg:w-auto lg:bg-none">
            <a
              className="pointer-events-none flex place-items-center gap-2 p-8 lg:pointer-events-auto lg:p-0"
              href="https://vercel.com?utm_source=create-next-app&utm_medium=default-template&utm_campaign=create-next-app"
              target="_blank"
              rel="noopener noreferrer"
            >
              By{' '}
              <Image
                src="/vercel.svg"
                alt="Vercel Logo"
                className="dark:invert"
                width={100}
                height={24}
                priority
              />
            </a>
          </div>
        </div>

        <div className="relative flex place-items-center before:absolute before:h-[300px] before:w-[450px] before:translate-x-1/3 before:bg-gradient-to-br before:from-pink-300 before:blur-2xl before:content-[''] after:absolute after:-z-20 after:h-[180px] after:w-[360px] after:translate-x-1/2 after:bg-gradient-to-r after:from-[#2196F3] after:blur-2xl after:content-[''] before:lg:h-[360px]">
          <h1 className="text-5xl font-bold text-center mb-8">
            Presidential Statue Research Platform
          </h1>
        </div>

        <div className="mb-32 grid text-center lg:mb-0 lg:grid-cols-4 lg:text-left">
          <p className="text-lg leading-relaxed">
            Welcome to the Presidential Statue Research Platform. Our mission is to
            achieve presidential-level excellence in researching every single statue,
            ensuring precision in every word chosen and defined. This platform leverages
            the principles outlined in the HOLC Guide to Legislative Drafting to provide
            unparalleled clarity and accuracy in legal and legislative analysis.
          </p>
        </div>

        <div className="w-full max-w-xl">
          <form onSubmit={handleSearch} className="flex items-center">
            <input
              type="text"
              placeholder="Search for statutes, provisions, or keywords..."
              className="flex-grow px-4 py-2 border border-gray-300 rounded-l-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 text-white rounded-r-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Search
            </button>
          </form>
        </div>
      </main>
    </>
  );
}

/*
Research Sources:

- HOLC Guide to Legislative Drafting (Provided Text)
- House Legislative Counsel's Manual on Drafting Style (Mentioned in Guide)
- Lawrence E. Filson and Sandra L. Strokoff, The Legislative Drafter's Desk Reference, 2nd. ed. (Mentioned in Guide)
- Tobias A. Dorsey, Legislative Drafter's Deskbook: A Practical Guide (Mentioned in Guide)
- Bryan A. Garner and Joseph Kimble, Essentials for Drafting Clear Legal Rules (Mentioned in Guide)
- Next.js Documentation (for frontend structure and components)
- Tailwind CSS Documentation (for styling)
*/