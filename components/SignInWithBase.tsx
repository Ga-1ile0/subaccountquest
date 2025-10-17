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
      // First, get the main wallet address
      const mainProvider = createBaseAccountSDK({
        appName: 'dammn',
        appChainIds: [base.id],
        paymasterUrls: {
          [base.id]: process.env.NEXT_PUBLIC_PAYMASTER_PROXY_SERVER_URL
        }
        // No subAccounts config to get main account
      }).getProvider();

      const mainEthRequestAccountsResponse = await mainProvider.request({
        method: 'eth_requestAccounts'
      });

      console.log('Main eth request accounts response:', mainEthRequestAccountsResponse);

      const mainSwitchChainResponse = await mainProvider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x2105' }]
      });

      console.log('Main switch chain response:', mainSwitchChainResponse);

      // Get main wallet address
      const mainAccounts = (await mainProvider.request({ method: 'eth_accounts' })) as string[];
      if (!mainAccounts || mainAccounts.length === 0) {
        throw new Error('No main accounts found');
      }
      const mainWalletAddress = mainAccounts[0];

      // Now initialize the SDK with subaccounts for transactions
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

      console.log('Sub eth request accounts response:', ethRequestAccountsResponse);

      const switchChainResponse = await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x2105' }]
      });

      console.log('Sub switch chain response:', switchChainResponse);

      let subAccountAddress: string;
      let message: string;

      try {
        // Try the wallet_connect method first
        const connectResponse = (await provider.request({
          method: 'wallet_connect',
          params: [
            {
              version: '1',
              capabilities: {
                signInWithEthereum: {
                  chainId: '0x2105'
                }
              }
            }
          ]
        })) as {
          accounts: { address: string }[];
          signInWithEthereum?: {
            message: string;
          };
        };

        console.log('Connect response:', connectResponse);
        subAccountAddress = connectResponse.accounts[0].address;

        if (connectResponse.signInWithEthereum) {
          // If we get SIWE data from the response
          message = connectResponse.signInWithEthereum.message;
        } else {
          throw new Error('SIWE not supported by wallet_connect');
        }
      } catch (error) {
        console.log('⚠️ wallet_connect not available, falling back to manual signing', error);

        // Fallback: Get accounts directly
        const accounts = (await provider.request({ method: 'eth_accounts' })) as string[];
        if (!accounts || accounts.length === 0) {
          throw new Error('No accounts found');
        }
        subAccountAddress = accounts[0];

        // Create SIWE message manually
        const domain = 'dammns.xyz';
        const uri = window.location.origin;
        message = `${domain} wants you to sign in with your Ethereum account:\n${subAccountAddress}\n\ndammn microsavings auth\n\nURI: ${uri}\nVersion: 1\nChain ID: 8453\nIssued At: ${new Date().toISOString()}`;
      }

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
