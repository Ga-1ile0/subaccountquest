'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { LogOut, ChevronDown } from 'lucide-react';
import { SignInWithBaseButton } from '@/components/SignInWithBase';
import { useRouter } from 'next/navigation';
import { base } from 'viem/chains';
import { encodeFunctionData, erc20Abi, erc4626Abi, parseUnits, formatUnits, createPublicClient, http } from 'viem';
import { useReadContract } from 'wagmi';
import { toast } from 'react-toastify';
import { availableTokens } from '@/lib/tokens';
import { vaults } from '@/lib/vaults';

const MORPHO_API_URL = 'https://blue-api.morpho.org/graphql';

// Create public client outside component to prevent recreation on every render
const publicClient = createPublicClient({
  chain: base,
  transport: http(process.env.NEXT_PUBLIC_RPC_URL)
});

interface SubAccount {
  address: `0x${string}`;
  factory?: `0x${string}`;
  factoryData?: `0x${string}`;
}

interface VaultPosition {
  vaultAddress: string;
  vaultName: string;
  assetSymbol: string;
  shares: string;
  assets: string;
  apy: number;
}

interface VaultData {
  address: string;
  name: string;
  symbol: string;
  apy: number;
  netApy: number;
  totalAssets: string;
  totalAssetsUsd: string;
  totalSupply: string;
  asset: {
    address: string;
    symbol: string;
    decimals: number;
  };
}

export default function App() {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [mainWalletAddress, setMainWalletAddress] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [subAccount, setSubAccount] = useState<SubAccount | null>(null);
  const [provider, setProvider] = useState<any>(null);
  const [positions, setPositions] = useState<VaultPosition[]>([]);
  const [allVaultData, setAllVaultData] = useState<VaultData[]>([]);
  const [selectedVaultId, setSelectedVaultId] = useState<number>(1); // Default to first vault
  const [isDepositing, setIsDepositing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [confirmingAmount, setConfirmingAmount] = useState<number | null>(null);
  const router = useRouter();

  // Get selected vault data
  const selectedVault = vaults[selectedVaultId as keyof typeof vaults];
  const selectedVaultData = allVaultData.find(v => v.address.toLowerCase() === selectedVault?.address.toLowerCase());

  // Function to fetch blockchain position data for all vaults
  const fetchBlockchainPositions = useCallback(async (): Promise<VaultPosition[]> => {
    if (!subAccount) return [];

    const blockchainPositions: VaultPosition[] = [];

    // Get APY data from existing vault data
    const vaultApyMap = new Map(allVaultData.map(v => [v.address.toLowerCase(), v.apy]));

    for (const [vaultId, vault] of Object.entries(vaults)) {
      try {
        // Fetch shares using contract call
        // @ts-ignore - Type issues with erc4626Abi but functionality works
        const shares = (await publicClient.readContract({
          address: vault.address as `0x${string}`,
          abi: erc4626Abi,
          functionName: 'balanceOf',
          args: [subAccount.address]
        })) as bigint;

        if (shares > BigInt(0)) {
          // Convert shares to assets using contract call
          // @ts-ignore - Type issues with erc4626Abi but functionality works
          const assets = (await publicClient.readContract({
            address: vault.address as `0x${string}`,
            abi: erc4626Abi,
            functionName: 'convertToAssets',
            args: [shares]
          })) as bigint;

          blockchainPositions.push({
            vaultAddress: vault.address,
            vaultName: vault.name,
            assetSymbol: vault.asset,
            shares: shares.toString(),
            assets: assets.toString(),
            apy: vaultApyMap.get(vault.address.toLowerCase()) || 0
          });
        }
      } catch (error) {
        console.error(`Error fetching position for vault ${vault.name}:`, error);
      }
    }

    return blockchainPositions;
  }, [subAccount, allVaultData]);

  // Helper function to extract transaction hash from RPC response
  const extractTxHash = (callsId: any): string => {
    // Handle different response formats from wallet_sendCalls
    let txHash: string;

    if (typeof callsId === 'string') {
      txHash = callsId;
    } else if (callsId && typeof callsId === 'object') {
      // Handle object response - check common properties
      txHash = callsId.hash || callsId.transactionHash || callsId.txHash || callsId.id || String(callsId);
    } else {
      txHash = String(callsId);
    }

    // The RPC returns a concatenated string: txHash + additional data
    // Transaction hash is always 66 characters (0x + 64 hex chars)
    if (txHash && typeof txHash === 'string' && txHash.startsWith('0x') && txHash.length > 66) {
      return txHash.substring(0, 66);
    }
    return txHash || '';
  };

  // Fetch vault data for APY display
  const fetchVaultData = useCallback(async () => {
    try {
      const query = `
        query GetVaults($addresses: [String!]!, $chainId: Int!) {
          vaults(
            where: {
              address_in: $addresses
              chainId_in: [$chainId]
            }
          ) {
            items {
              address
              name
              symbol
              state {
                apy
                netApy
                totalAssets
                totalAssetsUsd
                totalSupply
              }
              asset {
                address
                symbol
                decimals
              }
            }
          }
        }
      `;

      // Get all vault addresses from the vaults object
      const vaultAddresses = Object.values(vaults).map(vault => vault.address.toLowerCase());

      const response = await fetch(MORPHO_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          variables: {
            addresses: vaultAddresses,
            chainId: 8453
          }
        })
      });

      const data = await response.json();

      if (data.errors) {
        console.error('GraphQL errors:', data.errors);
        return;
      }

      const vaultItems = data.data?.vaults?.items || [];
      const formattedVaultData: VaultData[] = vaultItems.map((vault: any) => ({
        address: vault.address,
        name: vault.name,
        symbol: vault.symbol,
        apy: vault.state?.apy || 0,
        netApy: vault.state?.netApy || 0,
        totalAssets: vault.state?.totalAssets || '0',
        totalAssetsUsd: vault.state?.totalAssetsUsd || '0',
        totalSupply: vault.state?.totalSupply || '0',
        asset: vault.asset
      }));

      setAllVaultData(formattedVaultData);
    } catch (error) {
      console.error('Failed to fetch vault data:', error);
    }
  }, []);

  // Handle sign in from SignInWithBase
  // Handle sign in and set up provider
  const handleSignIn = useCallback(
    async (address: string, authProvider: any, mainWalletAddress?: string) => {
      console.log('User authenticated with address:', address);
      setIsSignedIn(true);
      setWalletAddress(address);
      setMainWalletAddress(mainWalletAddress || address);
      console.log('Wallet address (subaccount):', address);
      console.log('Main wallet address:', mainWalletAddress || address);
      setProvider(authProvider);
    },
    [setWalletAddress]
  );

  // Handle sign out

  // Create or get sub-account when provider and wallet address are available
  const createOrGetSubAccount = useCallback(async () => {
    if (!provider || !walletAddress) return;

    try {
      console.log('🔍 Checking for existing sub-account...');

      // Get existing sub-account
      const response = (await provider.request({
        method: 'wallet_getSubAccounts',
        params: [
          {
            account: walletAddress,
            domain: window.location.origin
          }
        ]
      })) as { subAccounts: SubAccount[] };

      if (response.subAccounts && response.subAccounts.length > 0) {
        console.log('✅ Found existing sub-account:', response.subAccounts[0].address);
        setSubAccount(response.subAccounts[0]);
      } else {
        console.log('🆕 Creating new sub-account...');
        const newSubAccount = (await provider.request({
          method: 'wallet_addSubAccount',
          params: [
            {
              account: {
                type: 'create'
              }
            }
          ]
        })) as SubAccount;
        console.log('✅ Sub-account created:', newSubAccount.address);
        setSubAccount(newSubAccount);
      }
    } catch (error) {
      console.error('❌ Failed to create/get sub-account:', error);
      toast.error('Failed to setup sub-account');
    } finally {
      setIsLoading(false);
    }
  }, [provider, walletAddress]);

  // Fetch vault positions
  const fetchPositions = useCallback(async () => {
    if (!subAccount) return [];

    try {
      // Use blockchain data for real-time position updates
      const blockchainPositions = await fetchBlockchainPositions();
      setPositions(blockchainPositions);
      return blockchainPositions;
    } catch (error) {
      console.error('Failed to fetch positions:', error);
      return [];
    }
  }, [subAccount, fetchBlockchainPositions]);

  // Create sub-account when signed in
  useEffect(() => {
    if (isSignedIn && provider && walletAddress && !subAccount) {
      createOrGetSubAccount();
    }
  }, [isSignedIn, provider, walletAddress, subAccount, createOrGetSubAccount]);

  // Fetch positions when sub-account is ready
  useEffect(() => {
    if (subAccount) {
      fetchPositions();
    }
  }, [subAccount, fetchPositions]);

  // Fetch vault data on app load
  useEffect(() => {
    fetchVaultData();
  }, [fetchVaultData]);

  // Handle deposit confirmation
  const handleDeposit = async (amount: number) => {
    // First click - show confirmation
    if (confirmingAmount !== amount) {
      setConfirmingAmount(amount);
      return;
    }

    // Second click - proceed with deposit
    if (!provider || !subAccount) return;

    setIsDepositing(true);
    const toastId = toast.loading(`Depositing ${amount} USDC...`);
    console.log('Depositing', amount, 'USDC...');

    try {
      // Reset confirming state
      setConfirmingAmount(null);

      const token = availableTokens.find(t => t.symbol === 'USDC');
      if (!token) throw new Error('USDC token not found');

      const amountInTokenUnits = parseUnits(amount.toString(), token.decimals);
      console.log('Amount in token units:', amountInTokenUnits);

      if (!selectedVault) throw new Error('No vault selected');

      // Prepare transactions
      const approveTx = {
        to: selectedVault.asset,
        data: encodeFunctionData({
          abi: erc20Abi,
          functionName: 'approve',
          args: [selectedVault.address, amountInTokenUnits]
        })
      };

      const depositTx = {
        to: selectedVault.address,
        // @ts-ignore - Type issues with erc4626Abi but functionality works
        data: encodeFunctionData({
          abi: erc4626Abi,
          functionName: 'deposit',
          args: [amountInTokenUnits, subAccount.address]
        })
      };
      console.log('subAccount address:', subAccount.address);
      console.log('chainId:', `0x${base.id.toString(16)}`);

      // Send calls using sub-account
      const callsId = await provider.request({
        method: 'wallet_sendCalls',
        params: [
          {
            version: '1.0',
            atomicRequired: true,
            chainId: `0x${base.id.toString(16)}`,
            from: subAccount.address,
            calls: [approveTx, depositTx],
            capabilities: {
              paymasterService: {
                url: process.env.NEXT_PUBLIC_PAYMASTER_PROXY_SERVER_URL
              }
            }
          }
        ]
      });

      console.log('Raw callsId response:', callsId, 'Type:', typeof callsId);
      const txHash = extractTxHash(callsId);
      console.log('✅ Deposit transaction sent:', txHash);
      toast.update(toastId, {
        render: (
          <div>
            Deposit successful! Updating position...
            <br />
            <a
              href={`https://basescan.org/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#3b82f6', textDecoration: 'underline' }}
            >
              View on Basescan
            </a>
          </div>
        ),
        type: 'success',
        isLoading: false,
        autoClose: 5000
      });

      toast.update(toastId, {
        render: 'Position updating...',
        type: 'default',
        isLoading: true,
        autoClose: false
      });

      // Poll for position update
      let attempts = 0;
      const maxAttempts = 85;
      const oldPositions = [...positions];

      const pollInterval = setInterval(async () => {
        attempts++;
        console.log(`Polling for position update (attempt ${attempts}/${maxAttempts})...`);

        try {
          // Use existing fetchPositions function and get the fresh positions
          const freshPositions = await fetchPositions();

          // Check if positions changed compared to the snapshot taken before polling
          const hasChanged =
            freshPositions.length !== oldPositions.length ||
            freshPositions.some(newPos => {
              const oldPos = oldPositions.find(p => p.vaultAddress.toLowerCase() === newPos.vaultAddress.toLowerCase());
              return !oldPos || oldPos.assets !== newPos.assets;
            });

          if (hasChanged || attempts >= maxAttempts) {
            clearInterval(pollInterval);
            if (hasChanged) {
              toast.dismiss(toastId);
              toast.success(
                <div>
                  Position updated!{' '}
                  <a
                    href={`https://basescan.org/tx/${txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    View on Basescan
                  </a>
                </div>,
                {
                  autoClose: 5000
                }
              );
            }
          }
        } catch (error) {
          console.error('Error polling for position update:', error);
          if (attempts >= maxAttempts) {
            clearInterval(pollInterval);
          }
        }
      }, 3000);
    } catch (error) {
      console.error('Deposit failed:', error);

      let errorMessage = 'Deposit failed';
      if (error instanceof Error) {
        if (error.message.includes('insufficient balance') || error.message.includes('gas')) {
          errorMessage = 'Insufficient gas balance. Please check your paymaster configuration.';
        } else if (error.message.includes('Paymaster service')) {
          errorMessage = 'Paymaster service unavailable. Transaction may require gas fees.';
        } else {
          errorMessage = error.message;
        }
      }

      toast.update(toastId, {
        render: errorMessage,
        type: 'error',
        isLoading: false,
        autoClose: 5000
      });
    } finally {
      setIsDepositing(false);
    }
  };

  // Cancel deposit confirmation
  const cancelDeposit = () => {
    setConfirmingAmount(null);
  };

  // Handle withdrawal
  const handleWithdraw = async (vaultAddress: string) => {
    if (!provider || !subAccount) return;

    setIsWithdrawing(true);
    const toastId = toast.loading('Withdrawing...');

    try {
      const position = positions.find(p => p.vaultAddress.toLowerCase() === vaultAddress.toLowerCase());
      if (!position) throw new Error('Position not found');

      const withdrawTx = {
        to: vaultAddress as `0x${string}`,
        // @ts-ignore - Type issues with erc4626Abi but functionality works
        data: encodeFunctionData({
          abi: erc4626Abi,
          functionName: 'redeem',
          args: [BigInt(position.shares), mainWalletAddress as `0x${string}`, subAccount.address]
        }),
        value: '0x0'
      };

      console.log('Withdrawal transaction:', withdrawTx);

      const callsId = await provider.request({
        method: 'wallet_sendCalls',
        params: [
          {
            version: '1.0',
            atomicRequired: true,
            chainId: `0x${base.id.toString(16)}`,
            from: subAccount.address,
            calls: [withdrawTx],
            capabilities: {
              paymasterService: {
                url: process.env.NEXT_PUBLIC_PAYMASTER_PROXY_SERVER_URL
              }
            }
          }
        ]
      });

      console.log('Raw callsId response:', callsId, 'Type:', typeof callsId);
      const txHash = extractTxHash(callsId);
      console.log('✅ Withdrawal transaction sent:', txHash);
      toast.update(toastId, {
        render: (
          <div>
            Withdrawal successful!
            <br />
            <a
              href={`https://basescan.org/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#3b82f6', textDecoration: 'underline' }}
            >
              View on Basescan
            </a>
          </div>
        ),
        type: 'success',
        isLoading: false,
        autoClose: 5000
      });

      // Optimistically remove position
      setPositions(prev => prev.filter(p => p.vaultAddress.toLowerCase() !== vaultAddress.toLowerCase()));
    } catch (error) {
      console.error('Withdrawal failed:', error);
      toast.update(toastId, {
        render: 'Withdrawal failed',
        type: 'error',
        isLoading: false,
        autoClose: 5000
      });
    } finally {
      setIsWithdrawing(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('dammn_auth');
    setIsSignedIn(false);
    setWalletAddress(null);
    setMainWalletAddress(null);
    setSubAccount(null);
    setPositions([]);
    router.push('/');
  };

  if (!isSignedIn) {
    return (
      <div className="min-h-screen bg-[#525252] flex items-center justify-center p-4">
        <Card className="w-full max-w-xl border-black border-[3px] bg-[#D9D9D9]">
          <CardHeader className="text-center space-y-4">
            <CardTitle className="text-2xl font-bold">Welcome to dammn</CardTitle>
            <CardDescription>Please sign in with Base to continue</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center p-6 pt-0">
            <SignInWithBaseButton onSignIn={handleSignIn} colorScheme="light" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#525252] flex items-center justify-center p-4">
        <Card className="w-full max-w-xl border-black border-[3px] bg-[#D9D9D9]">
          <CardHeader className="text-center space-y-4">
            <CardTitle className="text-2xl font-bold">Loading...</CardTitle>
            <CardDescription>Setting up your account...</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center p-6 pt-0">
            <div className="animate-spin h-8 w-8 border-4 border-black rounded-full border-t-transparent"></div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatAssetAmount = (assets: string, decimals: number = 6) => {
    try {
      const formatted = formatUnits(BigInt(assets), decimals);
      return parseFloat(formatted).toFixed(2);
    } catch {
      return '0.00';
    }
  };

  return (
    <div className="min-h-screen bg-[#525252] relative overflow-hidden flex items-center justify-center p-4">
      <Card className="w-full max-w-3xl border-black border-[3px] min-h-[30rem] bg-[#D9D9D9] flex flex-col">
        <CardHeader className="flex-shrink-0 flex flex-row justify-between items-center -mt-2 px-6">
          <div className="text-lg">Deposit</div>
          {[0.1, 0.5, 1, 2].map(amount => (
            <div key={amount} className="relative">
              {confirmingAmount === amount && (
                <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                  Confirm
                </div>
              )}
              <button
                onClick={() => handleDeposit(amount)}
                disabled={isDepositing || !subAccount}
                className={`text-black flex flex-row items-center text-lg border-2 px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  confirmingAmount === amount
                    ? 'bg-green-200 border-green-500 hover:bg-green-300'
                    : 'bg-[#D9D9D9] border-black hover:bg-[#c4c4c4]'
                }`}
              >
                {confirmingAmount === amount ? `Confirm ${amount} USDC` : `${amount} USDC`}
              </button>
              {confirmingAmount === amount && (
                <button
                  onClick={cancelDeposit}
                  className="absolute -right-2 -top-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600"
                  title="Cancel"
                >
                  ×
                </button>
              )}
            </div>
          ))}
          <LogOut onClick={handleLogout} height={26} width={26} className="mt-2 text-[#850000] cursor-pointer" />
        </CardHeader>

        <CardContent className="flex-1 flex flex-col p-6 overflow-y-auto max-h-[60vh]">
          {/* Vault Selection Dropdown */}
          <div className="mb-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-between border-2 border-black bg-[#D9D9D9] hover:bg-[#c4c4c4] text-black"
                >
                  <div className="flex flex-row justify-between w-full items-start">
                    <span className="font-medium">
                      {selectedVaultData?.name || selectedVault?.name || 'Loading...'}
                    </span>
                    <span className="text-sm text-gray-600">
                      APY:{' '}
                      {selectedVaultData
                        ? ((selectedVaultData.netApy || selectedVaultData.apy) * 100).toFixed(2)
                        : '0.00'}
                      %
                    </span>
                  </div>
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-full min-w-[720px] bg-[#D9D9D9] border-2 border-black">
                {Object.entries(vaults).map(([id, vault]) => {
                  const vaultData = allVaultData.find(v => v.address.toLowerCase() === vault.address.toLowerCase());
                  return (
                    <DropdownMenuItem
                      key={id}
                      onClick={() => setSelectedVaultId(Number(id))}
                      className="flex flex-col items-start p-3 hover:bg-[#c4c4c4] cursor-pointer"
                    >
                      <div className="flex justify-between w-full">
                        <span className="font-medium text-black">{vault.name}</span>
                        <span className="text-sm text-gray-600">
                          APY: {vaultData ? ((vaultData.netApy || vaultData.apy) * 100).toFixed(2) : 'Loading...'}%
                        </span>
                      </div>
                      <span className="text-xs text-gray-500 mt-1">
                        {vault.address.slice(0, 6)}...{vault.address.slice(-4)}
                      </span>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {!subAccount ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-gray-600">Setting up your account...</p>
            </div>
          ) : (
            (() => {
              // Filter positions for the selected vault
              const selectedVaultPosition = positions.find(
                p => p.vaultAddress.toLowerCase() === selectedVault?.address.toLowerCase()
              );

              return selectedVaultPosition ? (
                <div className="space-y-4">
                  <div className="flex flex-col w-full border-2 border-[#008512] rounded-lg p-4 bg-white/50">
                    <p className="my-2 text-base font-bold mb-3 border-b border-gray-400 pb-2">
                      {selectedVaultPosition.vaultName}
                    </p>
                    <div className="my-2 flex items-center gap-2 justify-between text-sm text-gray-700">
                      <p>Current APY</p>
                      <p className="my-2 font-semibold">
                        {selectedVaultData
                          ? ((selectedVaultData.netApy || selectedVaultData.apy) * 100).toFixed(2)
                          : (selectedVaultPosition.apy * 100).toFixed(2)}
                        %
                      </p>
                    </div>
                    <div className="my-2 flex items-center gap-2 justify-between text-base mt-2 font-bold">
                      <p>Total:</p>
                      <p>{formatAssetAmount(selectedVaultPosition.assets, 6)} USDC</p>
                    </div>

                    <Button
                      onClick={() => handleWithdraw(selectedVaultPosition.vaultAddress)}
                      disabled={isWithdrawing}
                      className="mt-4 border-2 shadow-[-4px_4px_0px_#D9D9D9,-4px_4px_0px_2px_#008512] border-[#008512] text-[#008512] bg-transparent hover:bg-[#008512] hover:text-white rounded-xl px-6"
                    >
                      {isWithdrawing ? 'Withdrawing...' : 'Withdraw All'}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="mb-4 flex flex-col w-full border-2 border-gray-400 rounded-lg p-4 bg-[#D9D9D9] opacity-75">
                    <p className="my-2 text-base mb-3 border-b border-gray-400 pb-2">
                      {selectedVaultData?.name || selectedVault?.name || 'Loading...'}
                    </p>
                    <div className="my-2 flex items-center gap-2 justify-between text-sm text-gray-600">
                      <p>Current APY</p>
                      <p>
                        {selectedVaultData
                          ? ((selectedVaultData.netApy || selectedVaultData.apy) * 100).toFixed(2)
                          : '0.00'}
                        %
                      </p>
                    </div>

                    <div className="my-2 flex items-center gap-2 justify-between text-sm text-gray-600">
                      <p>Your Position</p>
                      <p>0.00 USDC</p>
                    </div>
                    <div className="my-2 flex items-center gap-2 justify-between text-base mt-2 text-gray-600">
                      <p>Total:</p>
                      <p>0.00 USDC</p>
                    </div>

                    <Button
                      disabled
                      className="mt-4 border-2 shadow-[-4px_4px_0px_#D9D9D9,-4px_4px_0px_2px_#374151] border-[#374151] text-[#374151] bg-transparent rounded-xl px-6 cursor-not-allowed"
                    >
                      No Position
                    </Button>
                  </div>
                </div>
              );
            })()
          )}
        </CardContent>
      </Card>
    </div>
  );
}
