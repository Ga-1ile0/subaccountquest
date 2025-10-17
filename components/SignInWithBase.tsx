'use client';

import React, { useState, useEffect } from 'react';
import { createBaseAccountSDK } from '@base-org/account';
import { base } from 'viem/chains';

interface SignInWithBaseProps {
  onSignIn: (address: string, provider?: any, mainWalletAddress?: string) => void;
  colorScheme?: 'light' | 'dark';
}

// Auth storage interface

export const SignInWithBaseButton = ({ onSignIn, colorScheme = 'light' }: SignInWithBaseProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const isLight = colorScheme === 'light';

  const handleSignIn = async () => {
    setIsLoading(true);
    try {
      // Initialize the SDK with subaccounts for transactions
      const provider = createBaseAccountSDK({
        appName: 'dammn',
        appChainIds: [base.id],
        paymasterUrls: {
          [base.id]: process.env.NEXT_PUBLIC_PAYMASTER_PROXY_SERVER_URL
        },
        subAccounts: {
          creation: 'on-connect',
          defaultAccount: 'sub'
        }
      }).getProvider();

      const ethRequestAccountsResponse = await provider.request({
        method: 'eth_requestAccounts'
      });
      const mainWalletAddress = ethRequestAccountsResponse[1];
      const subAccountAddress = ethRequestAccountsResponse[0];

      console.log('Sub eth request accounts response:', ethRequestAccountsResponse);

      const switchChainResponse = await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x2105' }]
      });

      console.log('Sub switch chain response:', switchChainResponse);
      console.log('Sub-account address:', subAccountAddress);
      console.log('Main wallet address:', mainWalletAddress);

      // Notify parent component with both addresses and provider
      onSignIn(subAccountAddress, provider, mainWalletAddress);
    } catch (err) {
      console.error('Sign in failed:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleSignIn}
      disabled={isLoading}
      className={`
        flex items-center justify-center gap-2 px-8 py-5 rounded-lg cursor-pointer
        font-medium text-lg min-w-64 h-14 transition-all duration-200
        ${
          isLight
            ? 'bg-white text-black border-2 border-gray-200 hover:bg-gray-50'
            : 'bg-black text-white border-2 border-gray-700 hover:bg-gray-900'
        }
        ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
      `}
    >
      <div
        className={`
        w-4 h-4 rounded-sm flex-shrink-0
        ${isLight ? 'bg-blue-700' : 'bg-white'}
      `}
      />
      <span>{isLoading ? 'Signing in...' : 'Sign in with Base'}</span>
    </button>
  );
};
