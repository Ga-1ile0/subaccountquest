"use client";

import { type ReactNode } from "react";
import { base } from "wagmi/chains";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, createConfig, http } from "wagmi";

const queryClient = new QueryClient();

const wagmiConfig = createConfig({
    chains: [base],
    transports: {
        [base.id]: http(),
    },
    ssr: true,
});

export function Providers(props: { children: ReactNode }) {
    return (
        <WagmiProvider config={wagmiConfig}>
            <QueryClientProvider client={queryClient}>
                {props.children}
            </QueryClientProvider>
        </WagmiProvider>
    );
}
