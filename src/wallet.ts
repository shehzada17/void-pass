import { createAppKit } from '@reown/appkit'
import { EthersAdapter } from '@reown/appkit-adapter-ethers'
import { bsc } from '@reown/appkit/networks'
import { UniversalProvider } from '@walletconnect/universal-provider'
import { Capacitor } from '@capacitor/core'

const projectId = import.meta.env.VITE_PROJECT_ID

if (!projectId) {
  throw new Error('Missing VITE_PROJECT_ID in .env')
}

const metadata = {
  name: 'VOIDPass',
  description: 'VOIDPass NFT and VOID Rewards on BNB Smart Chain',
  url: 'https://void-pass.vercel.app',
  icons: ['https://void-pass.vercel.app/favicon.svg'],
}

const universalProvider = await UniversalProvider.init({
  projectId,
  metadata: {
    ...metadata,
    ...(Capacitor.isNativePlatform() ? {
      redirect: { native: 'com.voidpass.app://' },
    } : {}),
  },
})

export const appKit = createAppKit({
  adapters: [new EthersAdapter()],
  networks: [bsc],
  defaultNetwork: bsc,
  projectId,
  metadata,
  universalProvider,
  features: {
    analytics: false,
    email: false,
    socials: [],
  },
})

export async function openWalletConnect() {
  await appKit.open({ view: 'Connect' })
}

export async function ensureBscNetwork() {
  if (Number(appKit.getChainId()) !== 56) {
    await appKit.switchNetwork(bsc)
  }

  if (Number(appKit.getChainId()) !== 56) {
    throw new Error('Please connect to BNB Smart Chain Mainnet.')
  }
}

export async function connectWalletAddress(): Promise<string> {
  return new Promise((resolve, reject) => {
    let unsubscribe = () => {}
    let timeout: ReturnType<typeof setTimeout>

    const cleanup = () => {
      unsubscribe()
      clearTimeout(timeout)
    }

    unsubscribe = appKit.subscribeAccount((account) => {
      if (account.isConnected && account.address) {
        cleanup()
        resolve(account.address)
      }
    }, 'eip155')

    timeout = setTimeout(() => {
      cleanup()
      reject(new Error('Wallet connection timed out. Please try again.'))
    }, 120000)

    appKit.open({ view: 'Connect' }).catch((error) => {
      cleanup()
      reject(error)
    })
  })
}
