
import { useEffect, useState } from 'react'
import { BrowserProvider, JsonRpcProvider, Contract, formatEther } from 'ethers'
import './App.css'
import { CONTRACT_ADDRESS, CONTRACT_ABI } from './contract'

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
      on?: (event: string, callback: (...args: unknown[]) => void) => void
      removeListener?: (event: string, callback: (...args: unknown[]) => void) => void
    }
  }
}

const CHAIN_ID = '0x61'
const RPC_URL = 'https://bsc-testnet-dataseed.bnbchain.org'

function App() {
  const [wallet, setWallet] = useState('')
  const [walletError, setWalletError] = useState('')
  const [status, setStatus] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [totalMinted, setTotalMinted] = useState(0)
  const [mintedCount, setMintedCount] = useState(0)
  const [maxSupply, setMaxSupply] = useState(10000)
  const [maxPerWallet, setMaxPerWallet] = useState(10)
  const [mintFee, setMintFee] = useState('0.00018')
  const [loading, setLoading] = useState(false)

  const remaining = Math.max(0, maxPerWallet - mintedCount)

  async function getContract(readOnly = false) {
    const provider = readOnly
      ? new JsonRpcProvider(RPC_URL)
      : new BrowserProvider(window.ethereum as never)

    if (readOnly) {
      return new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider)
    }

    const signer = await provider.getSigner()
    return new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer)
  }

  async function ensureTestnet() {
    if (!window.ethereum) {
      throw new Error('Browser wallet not detected. Install a compatible wallet.')
    }

    const chainId = await window.ethereum.request({
      method: 'eth_chainId',
    })

    if (chainId !== CHAIN_ID) {
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: CHAIN_ID }],
        })
      } catch (switchError: unknown) {
        const error = switchError as { code?: number }

        if (error.code === 4902) {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: CHAIN_ID,
              chainName: 'BNB Smart Chain Testnet',
              nativeCurrency: {
                name: 'tBNB',
                symbol: 'tBNB',
                decimals: 18,
              },
              rpcUrls: [RPC_URL],
              blockExplorerUrls: ['https://testnet.bscscan.com'],
            }],
          })
        } else {
          throw switchError
        }
      }
    }

    const confirmedChain = await window.ethereum.request({
      method: 'eth_chainId',
    })

    if (confirmedChain !== CHAIN_ID) {
      throw new Error('Please switch your wallet to BNB Smart Chain Testnet.')
    }
  }

  async function refreshData(account?: string) {
    try {
      const contract = await getContract(true)

      const [minted, supply, limit, fee] = await Promise.all([
        contract.totalMinted(),
        contract.MAX_SUPPLY(),
        contract.MAX_PER_WALLET(),
        contract.MINT_FEE(),
      ])

      setTotalMinted(Number(minted))
      setMaxSupply(Number(supply))
      setMaxPerWallet(Number(limit))
      setMintFee(formatEther(fee))

      if (account) {
        const walletMinted = await contract.mintedByWallet(account)
        setMintedCount(Number(walletMinted))
      } else {
        setMintedCount(0)
      }
    } catch (error) {
      console.error('Contract data read failed:', error)
      setWalletError('Contract data load failed. Please refresh the page.')
    }
  }

  async function connectWallet() {
    setWalletError('')
    setStatus('')

    if (!window.ethereum) {
      setWalletError('Wallet not detected. Please install a compatible wallet.')
      return
    }

    try {
      await ensureTestnet()

      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      }) as string[]

      if (accounts.length > 0) {
        setWallet(accounts[0])
        await refreshData(accounts[0])
      }
    } catch (error: unknown) {
      setWalletError(
        error instanceof Error ? error.message : 'Wallet connection failed.'
      )
    }
  }

  async function mintNFT() {
    setWalletError('')
    setStatus('')

    if (!wallet) {
      setWalletError('Please connect your wallet first.')
      return
    }

    if (quantity < 1 || quantity > remaining) {
      setWalletError(`You can mint up to ${remaining} more NFT(s).`)
      return
    }

    try {
      setLoading(true)
      await ensureTestnet()

      const contract = await getContract()
      const fee = await contract.MINT_FEE()
      const totalFee = fee * BigInt(quantity)

      setStatus('Confirm the mint transaction in your wallet…')

      const tx = await contract.mint(quantity, { value: totalFee })

      setStatus('Transaction submitted. Waiting for confirmation…')
      await tx.wait()

      setStatus('Mint successful! Your VOID PASS has been minted.')
      await refreshData(wallet)
    } catch (error: unknown) {
      setStatus('')
      setWalletError(
        error instanceof Error ? error.message : 'Mint transaction failed.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshData(wallet || undefined)

    const handleAccountsChanged = (...args: unknown[]) => {
      const accounts = args[0] as string[]
      const newWallet = accounts?.[0] || ''
      setWallet(newWallet)
      setMintedCount(0)
      if (newWallet) refreshData(newWallet)
    }

    const handleChainChanged = () => {
      setWalletError('')
      setStatus('')
      refreshData(wallet || undefined)
    }

    window.ethereum?.on?.('accountsChanged', handleAccountsChanged)
    window.ethereum?.on?.('chainChanged', handleChainChanged)

    return () => {
      window.ethereum?.removeListener?.('accountsChanged', handleAccountsChanged)
      window.ethereum?.removeListener?.('chainChanged', handleChainChanged)
    }
  }, [wallet])

  useEffect(() => {
    setQuantity(q => Math.min(Math.max(1, q), Math.max(1, remaining)))
  }, [remaining])

  return (
    <div className="app">
      <nav className="navbar">
        <div className="brand">✦ VOID<span>PASS</span></div>
        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#collection">Collection</a>
          <a href="#mint">Mint</a>
        </div>
        <button className="wallet-btn" onClick={connectWallet}>
          {wallet
            ? `${wallet.slice(0, 6)}...${wallet.slice(-4)}`
            : 'Connect Wallet'}
        </button>
      </nav>

      {walletError && (
        <div style={{
          color: '#ff8c9c',
          textAlign: 'center',
          padding: '12px',
          overflowWrap: 'anywhere',
        }}>
          {walletError}
        </div>
      )}

      {status && (
        <div style={{ color: '#c7a6ff', textAlign: 'center', padding: '12px' }}>
          {status}
        </div>
      )}

      <main id="home">
        <section className="hero">
          <div className="hero-left">
            <div className="eyebrow">● BNB CHAIN · DIGITAL COLLECTION</div>
            <h1>CLAIM YOUR<br/><span>VOID PASS.</span></h1>
            <p className="description">
              A new identity on the blockchain. Mint your exclusive Void Pass NFT.
              No mint price — just a small service fee.
            </p>
            <div className="buttons">
              <a href="#mint" className="primary">Explore & Mint ↗</a>
              <a href="#collection" className="secondary">Discover collection</a>
            </div>
            <div className="stats">
              <div><strong>{maxSupply.toLocaleString()}</strong><small>TOTAL SUPPLY</small></div>
              <div><strong>0 BNB</strong><small>NFT MINT PRICE</small></div>
            </div>
          </div>

          <div className="hero-right" id="collection">
            <div className="nft-card">
              <div className="card-top"><span>VOID PASS</span><span>001 / 10000</span></div>
              <div className="orb"><div className="orb-inner">✦</div></div>
              <div className="card-bottom"><small>COLLECTION</small><h2>Genesis Void</h2></div>
            </div>
            <div className="floating tag1">✧ DIGITAL COLLECTIBLE</div>
            <div className="floating tag2">BNB SMART CHAIN</div>
          </div>
        </section>

        <section id="mint" className="mint-section">
          <div className="mint-card">
            <div className="mint-heading">
              <div><small>THE MINT</small><h2>Claim your pass</h2></div>
              <span className="badge">FREE NFT</span>
            </div>

            <div className="progress-text">
              <span>Collection progress</span>
              <span>{totalMinted.toLocaleString()} / {maxSupply.toLocaleString()} minted</span>
            </div>
            <div className="progress">
              <div style={{ width: `${maxSupply ? (totalMinted / maxSupply) * 100 : 0}%` }}></div>
            </div>

            <div className="fee"><span>NFT mint price</span><strong>FREE · 0 BNB</strong></div>
            <div className="fee"><span>Service fee / NFT</span><strong>{mintFee} BNB</strong></div>
            <div className="fee"><span>Network</span><strong>BNB Smart Chain Testnet</strong></div>
            <div className="fee"><span>Mint limit</span><strong>{maxPerWallet} NFTs / wallet</strong></div>

            <div className="wallet-counter">
              <div><small>YOUR WALLET MINTED</small><strong>{mintedCount} / {maxPerWallet}</strong></div>
              <div><small>REMAINING ALLOWANCE</small><strong>{remaining}</strong></div>
            </div>

            <div className="quantity-control">
              <button type="button" disabled={quantity <= 1} onClick={() => setQuantity(q => Math.max(1, q - 1))}>−</button>
              <span>{quantity}</span>
              <button type="button" disabled={quantity >= remaining || remaining <= 0} onClick={() => setQuantity(q => Math.min(remaining, q + 1))}>+</button>
            </div>



            <button
              className="mint-button"
              disabled={!wallet || loading || remaining <= 0 || quantity > remaining}
              onClick={mintNFT}
            >
              {loading
                ? 'Transaction pending…'
                : wallet
                  ? 'Mint VOID PASS ↗'
                  : 'Connect wallet to mint'}
            </button>

            <p className="note">
              Service fee is sent to the recipient shown above. Network gas is separate and paid by your wallet.
            </p>
          </div>
        </section>

        <section className="about" id="about">
          <div><small>ABOUT THE COLLECTION</small><h2>One chain.<br/>10,000 identities.</h2></div>
          <p>Void Pass is a digital collectible for the next generation of on-chain explorers. Each pass lives on BNB Smart Chain.</p>
        </section>

        <footer>
          <div className="brand">✦ VOID<span>PASS</span></div>
          <p>© 2026 VOID PASS · BUILT ON BNB CHAIN</p>
        </footer>
      </main>
    </div>
  )
}

export default App
