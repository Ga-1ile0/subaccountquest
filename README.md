# DAMMN - Morpho Vault DeFi Application

A modern DeFi application built with Next.js that enables users to interact with Morpho vaults on Base network. Features vault selection, deposits, withdrawals, and real-time APY tracking with gasless transactions via paymaster integration.

## 🚀 Features

### 🏦 **Multi-Vault Support**
- **Vault Selection**: Interactive dropdown to choose from multiple Morpho vaults
- **Real-time APY**: Live APY data fetched from Morpho API
- **Dynamic Position Display**: View positions specific to selected vault

### 💰 **DeFi Operations**
- **Gasless Deposits**: Deposit USDC into selected Morpho vaults with paymaster sponsorship
- **Instant Withdrawals**: Withdraw all funds from vault positions
- **Transaction Tracking**: Real-time transaction status with Basescan links

### 🔐 **Base Account Integration**
- **Smart Account**: Seamless Base Account SDK integration
- **Farcaster Auth**: Sign in with Farcaster for identity verification
- **Paymaster Support**: Sponsored transactions for better UX

### 🎨 **Modern UI/UX**
- **Responsive Design**: Built with Tailwind CSS and shadcn/ui components
- **Real-time Updates**: Live position and balance updates
- **Toast Notifications**: User-friendly transaction feedback

## 🛠️ Tech Stack

- **Frontend**: Next.js 15, React 18, TypeScript
- **Styling**: Tailwind CSS, shadcn/ui components
- **Blockchain**: Viem, Wagmi, Base Account SDK
- **DeFi**: Morpho Protocol integration
- **Authentication**: Farcaster integration
- **Package Manager**: Bun

## 📋 Prerequisites

- Node.js 18+ or Bun
- Base network access
- Farcaster account (for authentication)

## ⚙️ Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd dammn
   ```

2. **Install dependencies**
   ```bash
   bun install
   # or
   npm install
   ```

3. **Environment Setup**
   
   Create a `.env` file in the root directory:
   ```env
   # OnchainKit Configuration
   NEXT_PUBLIC_ONCHAINKIT_PROJECT_NAME=dammn
   NEXT_PUBLIC_URL=https://your-domain.com
   NEXT_PUBLIC_ONCHAINKIT_API_KEY=your_onchainkit_api_key
   
   # Farcaster Authentication
   FARCASTER_HEADER=your_farcaster_header
   FARCASTER_PAYLOAD=your_farcaster_payload
   FARCASTER_SIGNATURE=your_farcaster_signature
   
   # Paymaster Configuration
   NEXT_PUBLIC_PAYMASTER_PROXY_SERVER_URL=your_paymaster_url
   
   # Optional App Metadata
   NEXT_PUBLIC_APP_ICON=
   NEXT_PUBLIC_APP_SUBTITLE=
   NEXT_PUBLIC_APP_DESCRIPTION=
   ```

4. **Start the development server**
   ```bash
   bun run dev
   # or
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000`

## 🏗️ Project Structure

```
├── app/
│   ├── page.tsx          # Main application page
│   ├── layout.tsx        # Root layout
│   ├── providers.tsx     # Wagmi and context providers
│   └── globals.css       # Global styles
├── components/
│   ├── ui/               # shadcn/ui components
│   └── SignInWithBase.tsx # Base authentication component
├── lib/
│   ├── vaults.ts         # Vault configurations
│   ├── tokens.ts         # Token definitions
│   └── utils.ts          # Utility functions
└── public/               # Static assets
```

## 🔧 Configuration

### Vault Configuration

Vaults are configured in `lib/vaults.ts`:

```typescript
export const vaults = {
  USDC: {
    address: '0x...',
    name: 'USDC Vault',
    asset: '0x...',
    decimals: 6
  },
  // Add more vaults...
}
```

### Supported Networks

- **Base Mainnet**: Primary network for production
- **Base Sepolia**: Testnet for development

## 📖 Usage Guide

### 1. **Connect Wallet**
- Click "Sign in with Base" to connect your Farcaster account
- The app will create a smart account for gasless transactions

### 2. **Select Vault**
- Use the dropdown above the position card to select a vault
- View real-time APY for each available vault

### 3. **Deposit Funds**
- Enter the amount of USDC to deposit
- Click "Deposit" - transaction will be sponsored (gasless)
- Monitor transaction status via toast notifications

### 4. **Withdraw Funds**
- View your position in the selected vault
- Click "Withdraw All" to exit the position
- Funds will be sent to your main wallet

### 5. **Track Performance**
- Monitor your positions across different vaults
- View current APY and total deposited amounts
- Switch between vaults to see individual positions

## 🔐 Security Features

- **Smart Account**: Non-custodial smart account implementation
- **Paymaster Integration**: Secure sponsored transaction handling
- **Input Validation**: Comprehensive validation on all user inputs
- **Error Handling**: Robust error handling with user-friendly messages

## 🚀 Deployment

### Build for Production

```bash
bun run build
# or
npm run build
```

### Start Production Server

```bash
bun run start
# or
npm run start
```

### Environment Variables for Production

Ensure all environment variables are properly set in your production environment, especially:
- `NEXT_PUBLIC_PAYMASTER_PROXY_SERVER_URL`
- `NEXT_PUBLIC_ONCHAINKIT_API_KEY`
- Farcaster authentication credentials

## 🧪 Development

### Available Scripts

- `bun run dev` - Start development server
- `bun run build` - Build for production
- `bun run start` - Start production server
- `bun run lint` - Run ESLint

### Code Style

The project uses:
- **ESLint** for code linting
- **Prettier** for code formatting
- **TypeScript** for type safety

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation for common solutions
- Review the error logs in the browser console

## 🔗 Links

- [Morpho Protocol](https://morpho.org/)
- [Base Network](https://base.org/)
- [Next.js Documentation](https://nextjs.org/docs)
- [shadcn/ui Components](https://ui.shadcn.com/)

---

Built with ❤️ using Next.js and the Base ecosystem.
