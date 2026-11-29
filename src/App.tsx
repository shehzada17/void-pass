
import { useEffect, useState } from 'react'
import { BrowserProvider, JsonRpcProvider, Contract } from 'ethers'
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

const CHAIN_ID = '0x38'
const RPC_URL = 'https://bsc-dataseed.bnbchain.org'

function App() {
  const [wallet, setWallet] = useState('')
  const [walletError, setWalletError] = useState('')
  const [status, setStatus] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [totalMinted, setTotalMinted] = useState(0)
  const [mintedCount, setMintedCount] = useState(0)
  const [maxSupply, setMaxSupply] = useState(10000)
  const [maxPerWallet, setMaxPerWallet] = useState(10)

  const [loading, setLoading] = useState(false)

  const remaining = Math.max(0, maxPerWallet - mintedCount)

  const [promptCopied, setPromptCopied] = useState(false)
  const agentPrompt = "I want to mint VOIDPass NFT using MY OWN Binance Agentic Wallet.\n\nOFFICIAL BINANCE AGENTIC WALLET\nUse the official Binance Agentic Wallet Skill:\nhttps://github.com/binance/binance-skills-hub\n\nRead the official Skill instructions and contract-call references. Check your installed baw CLI version and exact command syntax. Never guess CLI flags.\n\nVOIDPASS CONTRACT\nAddress: 0xa4A7b50a04a288c52C41dB2f93c56e69f04F8775\nNetwork: BNB Smart Chain Mainnet\nChain ID: 56\nRPC: https://bsc-dataseed.bnbchain.org\nExplorer: https://bscscan.com\nFunction: mint(uint256 quantity)\n\nMINT RULES\n- First NFT per wallet is free; gas is separate.\n- Each additional NFT costs 0.00018 BNB.\n- Maximum 10 NFTs per wallet, including previous mints.\n- Maximum collection supply: 10,000.\n\nWORKFLOW\n1. Use only my own Binance Agentic Wallet.\n2. Check baw wallet status, address, balance and settings.\n3. Stop if wallet is not connected or Developer Mode is disabled or expired.\n4. Verify BNB Smart Chain Mainnet, chain ID 56.\n5. Ask me how many NFTs I want, from 1 to 10.\n6. Read MAX_SUPPLY(), MAX_PER_WALLET(), MINT_FEE(), totalMinted(), and mintedByWallet(myWalletAddress) directly from the blockchain.\n7. Validate wallet limit and remaining collection supply.\n8. Calculate free quantity: one free NFT only if wallet mint count is zero.\n9. Calculate exact fee in wei using the on-chain MINT_FEE value.\n10. Encode mint(quantity) using ethers or viem and the verified contract ABI.\n11. Use the official Binance CLI contract-call preview workflow. Follow the installed Skill's exact syntax.\n12. Inspect simulation, gas estimate, balance changes, risk warnings and request ID. Stop if preview fails or risks cannot be verified.\n13. Show wallet address, quantity, free and paid quantity, exact mint fee, gas estimate and all warnings.\n14. Ask for my explicit approval.\n15. Only after approval, execute using the request ID from the successful preview and official CLI instructions.\n16. Verify the transaction receipt on BSC. Report success only after confirmed execution.\n17. Provide transaction hash and BscScan transaction link.\n\nSECURITY\nNever ask for private keys, seed phrases, QR pairing codes, passwords or authentication tokens.\nNever use another person's wallet.\nNever bypass Binance security checks, preview, risk warnings or user approval.\nIf the agent cannot access its own authorized Binance CLI, explain the limitation. Never pretend a transaction was executed.";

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

  async function ensureMainnet() {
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
              chainName: 'BNB Smart Chain Mainnet',
              nativeCurrency: {
                name: 'BNB',
                symbol: 'BNB',
                decimals: 18,
              },
              rpcUrls: [RPC_URL],
              blockExplorerUrls: ['https://bscscan.com'],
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
      throw new Error('Please switch your wallet to BNB Smart Chain Mainnet.')
    }
  }

  async function refreshData(account?: string) {
    try {
      const contract = await getContract(true)

      const [minted, supply, limit] = await Promise.all([
        contract.totalMinted(),
        contract.MAX_SUPPLY(),
        contract.MAX_PER_WALLET(),
      ])

      setTotalMinted(Number(minted))
      setMaxSupply(Number(supply))
      setMaxPerWallet(Number(limit))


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
      await ensureMainnet()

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
      await ensureMainnet()

      const contract = await getContract()
      const fee = await contract.MINT_FEE()
      const freeQuantity = mintedCount === 0 ? 1 : 0
      const paidQuantity = Math.max(0, quantity - freeQuantity)
      const totalFee = fee * BigInt(paidQuantity)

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
            <div className="eyebrow">● BNB CHAIN · DIGITAL COLLECTION</div>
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

            <div className="fee"><span>Network</span><strong>BNB Smart Chain Mainnet</strong></div>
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
              Network gas is separate and paid by your wallet.
            </p>
          </div>
        </section>

        <section className="agent-mint" id="agent-mint">
          <div className="agent-mint-heading">
            <small>AI-POWERED NFT MINTING</small>
            <h2>Mint with Binance Agentic Wallet.</h2>
            <p>Copy this prompt and give it to your AI agent to help mint your VOID PASS NFT.</p>
          </div>
          <textarea className="agent-prompt" value={agentPrompt} readOnly rows={12} />
          <button className="agent-copy-btn" onClick={async () => {
            try {
              await navigator.clipboard.writeText(agentPrompt)
              setPromptCopied(true)
            } catch {
              setWalletError('Clipboard access failed. Select and copy the prompt manually.')
            }
          }}>
            {promptCopied ? '✓ PROMPT COPIED' : 'COPY AI MINT PROMPT ↗'}
          </button>
          <p className="note">Review every transaction and approve it in your wallet. Never share your recovery phrase or private key.</p>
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





