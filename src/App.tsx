
import { useEffect, useState } from 'react'
import { BrowserProvider, JsonRpcProvider, Contract } from 'ethers'
import './App.css'
import { CONTRACT_ADDRESS, CONTRACT_ABI } from './contract'
import RewardsPanel from './RewardsPanel'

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
  const [freePromptCopied, setFreePromptCopied] = useState(false)
  const agentPrompt = "I want to mint VOIDPass NFT using MY OWN Binance Agentic Wallet on BNB Smart Chain Mainnet.\n\nOFFICIAL PROJECT DETAILS\nCollection: VOID PASS\nNetwork: BNB Smart Chain Mainnet\nChain ID: 56\nRPC: https://bsc-dataseed.bnbchain.org\nExplorer: https://bscscan.com\nContract: 0xa4A7b50a04a288c52C41dB2f93c56e69f04F8775\nContract name: VOIDPass\nToken symbol: VOID\nMint function: mint(uint256 quantity)\nMaximum supply: 10,000\nMaximum per wallet: 10 NFTs\n\nMINT PRICING\n- The first NFT for each wallet is free: 0 BNB mint fee. Network gas is still required.\n- After the first NFT, each additional NFT costs 0.00018 BNB.\n- If the wallet has never minted and requests multiple NFTs, the first is free and the remaining NFTs cost 0.00018 BNB each.\n- If the wallet has already minted, every additional NFT costs 0.00018 BNB each.\n- Never assume eligibility. Read the actual on-chain wallet mint count and contract state before calculating the fee.\n- Never exceed the wallet limit or collection supply.\n\nREQUIRED OFFICIAL WALLET SETUP\n1. Read the official Binance Agentic Wallet skill instructions before doing anything:\n   https://github.com/binance/binance-skills-hub\n2. If the skill is not installed, follow the official installation instructions for:\n   binance/binance-skills-hub/skills/binance-web3/binance-agentic-wallet\n3. Check the installed skill and CLI versions using the documented commands.\n4. Check wallet connection and obtain the user's own BSC address using the official CLI.\n5. Confirm the wallet is on BNB Smart Chain Mainnet, Chain ID 56.\n6. Never use a website owner's wallet or any hardcoded wallet address as the recipient. The connected user's own wallet must receive the NFT.\n\nMANDATORY PRE-MINT CHECKS\n1. Read the official skill documentation and relevant CLI help. Use only documented, current command syntax.\n2. Verify the contract address, chain ID, mint function and wallet address.\n3. Read the contract state: total supply, wallet minted count, remaining wallet allowance and mint fee.\n4. Calculate the exact mint fee for the requested quantity.\n5. Check the wallet's BNB balance and estimate network gas. Show estimated gas and total required BNB.\n6. Build the mint transaction for the exact requested quantity.\n7. Run the official Agentic Wallet transaction preview/simulation.\n8. Inspect simulation results, expected NFT recipient, token changes, warnings, risks, errors, gas information and request expiry.\n9. If simulation fails, data is inconsistent, gas is insufficient, or any risk is unclear, STOP and explain the issue.\n\nUSER APPROVAL IS REQUIRED\n- Before execution, clearly show the wallet address, network, contract, NFT quantity, mint fee, estimated gas and preview result.\n- Ask the user for explicit approval for this exact transaction.\n- Do not execute until the user explicitly approves.\n- Approval for one transaction does not authorize future transactions.\n- Never treat a preview, a connected wallet, or a CLI setting as user approval.\n- Execute only the exact previewed request after approval. Do not alter its recipient, quantity, value or calldata.\n\nAFTER EXECUTION\n1. Report the transaction hash and explorer link.\n2. Distinguish BROADCASTED/PENDING from CONFIRMED/SUCCESS.\n3. Wait for the transaction receipt and verify successful execution.\n4. Verify the NFT ownership on-chain for the user's wallet.\n5. Report the actual token ID if available and the final gas fee.\n6. If the transaction fails or remains pending, explain the actual status. Never claim the NFT was minted without confirmation.\n\nSECURITY RULES\n- Never ask for, display, store or transmit seed phrases, private keys, passwords, pairing codes, QR codes, API tokens or authentication secrets.\n- Never bypass wallet security, transaction preview, risk checks or user confirmation.\n- Never execute unrelated transfers, approvals, token swaps or contract calls.\n- Do not claim the website directly connects to a local CLI unless that capability is actually supported.\n- If wallet tools, signing or the required network are unsupported, stop and explain the limitation.\n- Use the official Binance Agentic Wallet skill and its documented CLI syntax. Do not invent commands or flags.\n\nMy request: Help me safely mint the requested number of VOIDPass NFTs to my own Binance Agentic Wallet. Start with read-only checks and ask for explicit approval before any transaction execution."

  const freeAgentPrompt = `Mint exactly ONE free VOIDPass NFT using my own connected Binance Agentic Wallet.

NETWORK: BNB Smart Chain Mainnet, Chain ID 56
CONTRACT: 0xa4A7b50a04a288c52C41dB2f93c56e69f04F8775
FUNCTION: mint(uint256 quantity)
QUANTITY: 1

CHECK BEFORE MINTING:
1. Verify my connected wallet and chain ID 56.
2. Read the contract supply and my wallet's minted count.
3. Confirm my wallet has minted zero NFTs.
4. Confirm exactly one NFT costs 0 BNB mint fee.
5. Check sufficient BNB for network gas.
6. Preview or simulate the exact mint(1) transaction.

FREE NFT ONLY:
If all checks pass, mint exactly one NFT with zero BNB mint payment.
Never pay 0.00018 BNB or any other mint fee.
Never switch to a paid mint or use another wallet.

STOP WITHOUT TRANSACTION if I have already minted, free eligibility is unavailable, the fee is not zero, supply or wallet limit is reached, gas is insufficient, or any check fails.

Use normal wallet signing and authorization. Never bypass wallet security or request my private key or recovery phrase.

After minting, wait for confirmation and verify the transaction receipt and wallet ownership. Report the transaction hash. Never claim success without on-chain confirmation.

STRICT RULE: FREE NFT ONLY. Never spend mint funds on my behalf.`;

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
          <a href="#mint">Mint</a><a href="#rewards">Claim Token</a><a href="#prompt">Prompt</a>
          <a href="#guide">NFT Guide</a>
          <a href="#faq">FAQ</a>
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
            <div className="eyebrow">BNB CHAIN | DIGITAL COLLECTION</div>
            <h1>CLAIM YOUR<br/><span>VOID PASS<br/><span className="hero-and">AND</span> TOKEN</span></h1>
            <p className="description">
              A new identity on the blockchain. Mint your exclusive Void Pass NFT.
              Your first NFT is free. Additional NFTs cost 0.00018 BNB each; network gas is separate.
            </p>
            <div className="buttons">
              <a href="#mint" className="primary">MINT</a>
              <a href="#rewards" className="secondary">CLAIM TOKEN</a>
              <a href="#prompt" className="secondary">AGENT</a>
            </div>
            <div className="stats">
              <div><strong>{maxSupply.toLocaleString()}</strong><small>TOTAL SUPPLY</small></div>
              <div><strong>FIRST FREE</strong><small>NFT PER WALLET</small></div>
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
          <div className="mint-layout">
          <div className="mint-card">
            <div className="mint-heading">
              <div><small>THE MINT</small><h2>Claim your pass</h2></div>
              <span className="badge">FIRST NFT FREE</span>
            </div>

            <div className="progress-text">
              <span>Collection progress</span>
              <span>{totalMinted.toLocaleString()} / {maxSupply.toLocaleString()} minted</span>
            </div>
            <div className="progress">
              <div style={{ width: `${maxSupply ? (totalMinted / maxSupply) * 100 : 0}%` }}></div>
            </div>

            <div className="fee"><span>First NFT per wallet</span><strong>FREE · 0 BNB</strong></div>
            <div className="fee"><span>Additional NFTs</span><strong>0.00018 BNB each</strong></div>

            <div className="fee"><span>Network</span><strong>BNB Smart Chain Mainnet</strong></div>
            <div className="fee"><span>Mint limit</span><strong>{maxPerWallet} NFTs / wallet</strong></div>

            <div className="wallet-counter">
              <div><small>YOUR WALLET MINTED</small><strong>{mintedCount} / {maxPerWallet}</strong></div>
              <div><small>REMAINING ALLOWANCE</small><strong>{remaining}</strong></div>
            </div>

            <div className="quantity-control">
              <button type="button" aria-label="Decrease mint quantity" disabled={quantity <= 1} onClick={() => setQuantity(q => Math.max(1, q - 1))}>−</button>
              <span>{quantity}</span>
              <button type="button" aria-label="Increase mint quantity" disabled={quantity >= remaining || remaining <= 0} onClick={() => setQuantity(q => Math.min(remaining, q + 1))}>+</button>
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
        
          <aside className="void-reward-guide">
            <div className="reward-guide-heading">
              <small>VOID TOKEN REWARDS</small>
              <h2>Mint more.<br/><span>Earn more VOID.</span></h2>
              <p>Rewards increase with your total NFTs minted per wallet.</p>
            </div>
            <div className="reward-guide-list">
              {[
                [1, "100"], [2, "1,000"], [3, "2,500"], [4, "5,000"],
                [5, "8,000"], [6, "12,000"], [7, "18,000"], [8, "25,000"],
                [9, "35,000"], [10, "50,000"]
              ].map(([n, reward]) => (
                <div className="reward-guide-row" key={n}>
                  <span>{n} NFT{n === 1 ? "" : "s"}</span>
                  <strong>{reward} VOID</strong>
                </div>
              ))}
            </div>
            <p className="reward-guide-note">Maximum reward: 50,000 VOID at 10 NFTs.</p>
          </aside>
        </div>
        </section>

        <RewardsPanel wallet={wallet} onConnect={connectWallet} />

        <section className="agent-mint" id="agent-mint">
          <div className="agent-mint-heading" id="prompt">
            <small>AI-POWERED NFT MINTING</small>
            <h2>Choose your minting prompt.</h2>
            <p>Choose FREE NFT ONLY or use the general prompt for regular minting.</p>
          </div>
          <div className="agent-prompt-grid">
            <div className="agent-prompt-card">
              <small className="agent-prompt-label">FREE MINT ONLY</small>
              <h3>Claim your first free NFT</h3>
              <p className="agent-prompt-description">Checks eligibility first. Stops if the free mint is unavailable. Never pays a mint fee.</p>
              <textarea className="agent-prompt" value={freeAgentPrompt} readOnly rows={12} />
              <button className="agent-copy-btn" onClick={async () => {
                try {
                  await navigator.clipboard.writeText(freeAgentPrompt);
                  setFreePromptCopied(true);
                  setTimeout(() => setFreePromptCopied(false), 2000);
                } catch {
                  setWalletError('Clipboard access failed. Select and copy the free prompt manually.');
                }
              }}>
                {freePromptCopied ? 'FREE PROMPT COPIED' : 'COPY FREE NFT PROMPT'}
              </button>
            </div>
            <div className="agent-prompt-card">
              <small className="agent-prompt-label">GENERAL MINT</small>
              <h3>Mint with Binance Agentic Wallet</h3>
              <p className="agent-prompt-description">Existing full prompt with standard minting checks and approval requirements.</p>
              <textarea className="agent-prompt" value={agentPrompt} readOnly rows={12} />
              <button className="agent-copy-btn" onClick={async () => {
                try {
                  await navigator.clipboard.writeText(agentPrompt);
                  setPromptCopied(true);
                  setTimeout(() => setPromptCopied(false), 2000);
                } catch {
                  setWalletError('Clipboard access failed. Select and copy the general prompt manually.');
                }
              }}>
                {promptCopied ? 'PROMPT COPIED' : 'COPY GENERAL PROMPT'}
              </button>
            </div>
          </div>
          <p className="note">Review wallet transaction details and complete the wallet's required signing authorization. Never share your recovery phrase or private key.</p>
        </section>
        <section className="about" id="about">
          <div><small>ABOUT THE COLLECTION</small><h2>One chain.<br/>10,000 identities.</h2></div>
          <p>Void Pass is a digital collectible for the next generation of on-chain explorers. Each pass lives on BNB Smart Chain.</p>
        </section>

        
        <section className="about" id="guide">
          <div><small>LEARN ABOUT NFTS</small><h2>NFTs, made simple.</h2></div>
          <p>An NFT is a unique digital token recorded on a blockchain. VOIDPass tokens are digital collectibles on BNB Smart Chain.</p>
        </section>
        <section className="about" id="how-to-mint">
          <div><small>HOW TO MINT</small><h2>Claim your VOIDPass.</h2></div>
          <p>Connect your wallet to BNB Smart Chain, open Mint and review the transaction. The first NFT per wallet has no mint fee. Each additional NFT costs 0.00018 BNB. Network gas fees are separate.</p>
        </section>
        <section className="about" id="gas-fees">
          <div><small>UNDERSTANDING GAS</small><h2>What are BNB gas fees?</h2></div>
          <p>Gas is the network fee paid to process blockchain transactions. It is separate from the mint price and may change with network conditions. Always review the final amount in your wallet.</p>
        </section>
        <section className="about" id="faq">
          <div><small>FREQUENTLY ASKED QUESTIONS</small><h2>VOIDPass FAQ.</h2></div>
          <p><strong>Is the first NFT free?</strong><br/>Yes, the first NFT per wallet has no mint fee. Gas is still required.</p>
          <p><strong>What do additional NFTs cost?</strong><br/>Each additional NFT costs 0.00018 BNB plus gas.</p>
          <p><strong>Which blockchain is used?</strong><br/>BNB Smart Chain mainnet.</p>
          <p><strong>Can I use an AI agent?</strong><br/>Yes. See the Prompt section and review transactions yourself.</p>
          <p><strong>Are blockchain transactions reversible?</strong><br/>Transactions are generally irreversible. Check details before approval.</p>
        </section>
        <section className="about" id="privacy">
          <div><small>PRIVACY POLICY</small><h2>Your privacy matters.</h2></div>
          <p>VOIDPass uses Vercel Analytics to understand general website traffic and page usage. Wallet addresses and transaction details may be publicly visible on BNB Smart Chain. Never share your seed phrase or private keys.</p>
        </section>
        <section className="about" id="terms">
          <div><small>TERMS OF USE</small><h2>Use VOIDPass responsibly.</h2></div>
          <p>VOIDPass is a digital collectible project, not an investment product or financial advice. Blockchain transactions may be irreversible and require network gas fees. Check transaction details before approval.</p>
        </section>


        <section className="about" id="contact">
          <div><small>GET IN TOUCH</small><h2>Contact VOIDPass.</h2></div>
          <p>Have a question about the VOIDPass collection, minting process or website? Contact us by email at <a href="mailto:israrbig121@gmail.com">israrbig121@gmail.com</a>. We welcome genuine questions and feedback.</p>
        </section>


      <section id="learning-center" style={{ padding: "72px 24px", maxWidth: "1100px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <p style={{ letterSpacing: "0.18em", textTransform: "uppercase" }}>Learn | Explore | Stay safe</p>
          <h2>VOIDPass Learning Center</h2>
          <p>Practical guides to NFTs, BNB Smart Chain, gas fees, wallet security and minting.</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "16px" }}>
          <a href='/learn/what-is-an-nft.html' className='learning-card'><img src='/learn/images/nft.svg' alt='NFT digital artwork' loading='lazy' /><div className='learning-card-content'><h3>What Is an NFT?</h3><p>Learn what NFTs are, how blockchain ownership works, what metadata means, and what to check before buying or minting an NFT.</p><span>Read guide →</span></div></a>
          <a href='/learn/bnb-smart-chain-guide.html' className='learning-card'><img src='/learn/images/chain.svg' alt='BNB Smart Chain illustration' loading='lazy' /><div className='learning-card-content'><h3>A Beginner's Guide to BNB Smart Chain</h3><p>A beginner-friendly guide to BNB Smart Chain, network settings, wallet addresses, smart contracts, explorers and transaction confirmations.</p><span>Read guide →</span></div></a>
          <a href='/learn/bnb-gas-fees-explained.html' className='learning-card'><img src='/learn/images/gas.svg' alt='Blockchain gas fee illustration' loading='lazy' /><div className='learning-card-content'><h3>Understanding BNB Smart Chain Gas Fees</h3><p>Understand blockchain gas, gas limits, network fees, failed transactions and why a free NFT mint may still require BNB.</p><span>Read guide →</span></div></a>
          <a href='/learn/wallet-security-for-nft-users.html' className='learning-card'><img src='/learn/images/security.svg' alt='Wallet security shield' loading='lazy' /><div className='learning-card-content'><h3>Wallet Security for NFT Collectors</h3><p>Protect your wallet while minting NFTs. Learn about recovery phrases, malicious signatures, approvals, fake sites and transaction checks.</p><span>Read guide →</span></div></a>
          <a href='/learn/how-to-mint-an-nft.html' className='learning-card'><img src='/learn/images/mint.svg' alt='NFT minting illustration' loading='lazy' /><div className='learning-card-content'><h3>How to Mint an NFT: Step by Step</h3><p>Learn the NFT minting process, wallet connection, network checks, gas fees, transaction confirmation and how to verify your new NFT.</p><span>Read guide →</span></div></a>
        </div>
        <p style={{ textAlign: "center", marginTop: "24px" }}><a href="/learn/">Explore all educational guides</a> <a href="/privacy-policy.html">Full Privacy Policy</a> | <a href="/terms.html">Terms of Use</a></p>
      </section>
<footer>
          <div className="brand">✦ VOID<span>PASS</span></div>
          <p>© 2026 VOID PASS · BUILT ON BNB CHAIN</p>
        
          <div className="nav-links">
            <a href="#about">About</a>
            <a href="#guide">NFT Guide</a>
            <a href="#how-to-mint">How to Mint</a>
            <a href="#gas-fees">Gas Fees</a>
            <a href="#faq">FAQ</a>
            <a href="#privacy">Privacy</a>
            <a href="#terms">Terms</a>
            <a href="#contact">Contact</a>
            <a href="https://x.com/voidpassnft" target="_blank" rel="noopener noreferrer">X / Twitter</a>
          </div>
</footer>
      </main>
    </div>
  )
}

export default App
