"use client";

import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { Button } from '@/components/ui/button';
import { somniaTestnet } from '@/lib/blockchain-config';

declare global {
  interface Window { ethereum: any; }
}

interface ConnectWalletButtonProps {
  onConnect: (address: string) => void;
}

export function ConnectWalletButton({ onConnect }: ConnectWalletButtonProps) {
  const [account, setAccount] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const switchOrAddNetwork = async () => {
    if (!window.ethereum) throw new Error("MetaMask not found");
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: ethers.toQuantity(somniaTestnet.chainId) }],
      });
    } catch (switchError: any) {
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: ethers.toQuantity(somniaTestnet.chainId),
            chainName: somniaTestnet.chainName,
            rpcUrls: [somniaTestnet.rpcUrl],
            nativeCurrency: somniaTestnet.nativeCurrency,
            blockExplorerUrls: [somniaTestnet.blockExplorerUrl],
          }],
        });
      } else { throw switchError; }
    }
  };

  const connectWallet = async () => {
    setIsLoading(true);
    if (window.ethereum) {
      try {
        await switchOrAddNetwork();
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const address = await signer.getAddress();
        setAccount(address);
        onConnect(address);
      } catch (error) { 
        console.error("Failed to connect wallet:", error);
        alert("Failed to connect wallet. Please try again.");
      } 
      finally { setIsLoading(false); }
    } else {
      alert("MetaMask not found! Please install the MetaMask extension.");
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length > 0) {
        setAccount(accounts[0]);
        onConnect(accounts[0]);
      } else {
        setAccount(null);
      }
    };
    if (window.ethereum) window.ethereum.on('accountsChanged', handleAccountsChanged);
    return () => { if (window.ethereum) window.ethereum.removeListener('accountsChanged', handleAccountsChanged); };
  }, [onConnect]);

  if (account) {
    return (
      <div className="text-white bg-green-600/50 px-4 py-2 rounded-md text-sm">
        Connected: {account.substring(0, 6)}...{account.substring(account.length - 4)}
      </div>
    );
  }
  return <Button onClick={connectWallet} disabled={isLoading}>{isLoading ? 'Connecting...' : 'Connect Wallet'}</Button>;
}