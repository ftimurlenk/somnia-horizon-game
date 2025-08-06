// Somnia Testnet ağının bilgileri
export const somniaTestnet = {
  chainName: 'Somnia Testnet',
  chainId: 50312,
  rpcUrl: 'https://dream-rpc.somnia.network/',
  blockExplorerUrl: 'https://shannon-explorer.somnia.network/',
  nativeCurrency: {
    name: 'Somnia Testnet Token',
    symbol: 'STT',
    decimals: 18,
  },
};

// SecureLeaderboard.sol kontratını Somnia Testnet'e dağıttıktan sonra
// alacağınız adresi buraya yapıştırın.
export const LEADERBOARD_CONTRACT_ADDRESS = "0x1C8DDEb50Cee115EA70B72fcbc9aeD7a2dBA13C9";

// Kendi backend API'nizin skor kaydetme URL'si.
export const BACKEND_API_URL = "http://somniahorizon.fun:3001/api/submit-score"; // Geliştirme için örnek URL
