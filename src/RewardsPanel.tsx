import { useEffect, useState } from 'react'
import { BrowserProvider, JsonRpcProvider, Contract, formatEther } from 'ethers'
import {
  VOID_TOKEN_ADDRESS,
  VOID_REWARDS_ADDRESS,
  VOID_TOKEN_ABI,
  VOID_REWARDS_ABI,
} from './rewards'

const RPC_URL = 'https://bsc-dataseed.bnbchain.org'
const CHAIN_ID = '0x38'
const NFT_ADDRESS = '0xa4A7b50a04a288c52C41dB2f93c56e69f04F8775'

const NFT_ABI = [
  'function mintedByWallet(address) view returns (uint256)',
]

type Props = {
  wallet: string
  onConnect: () => void
}

export default function RewardsPanel({ wallet, onConnect }: Props) {
  const [entitlement, setEntitlement] = useState('0')
  const [claimed, setClaimed] = useState('0')
  const [totalClaimed, setTotalClaimed] = useState('0')
  const [balance, setBalance] = useState('0')
  const [mintCount, setMintCount] = useState(0)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [tokenCopied, setTokenCopied] = useState(false)

  async function refreshPoolProgress() {
    try {
      const provider = new JsonRpcProvider(RPC_URL)
      const rewards = new Contract(VOID_REWARDS_ADDRESS, VOID_REWARDS_ABI, provider)
      const value = await rewards.totalClaimed()
      setTotalClaimed(formatEther(value))
    } catch {
      // Keep the last successfully loaded global claimed value.
    }
  }

  useEffect(() => {
    refreshPoolProgress()
    const interval = setInterval(refreshPoolProgress, 30000)
    return () => clearInterval(interval)
  }, [])

  async function refresh() {
    if (!wallet) {
      setEntitlement('0')
      setClaimed('0')
      setBalance('0')
      setMintCount(0)
      setError('')
      return
    }

    try {
      const provider = new JsonRpcProvider(RPC_URL)

      const nft = new Contract(NFT_ADDRESS, NFT_ABI, provider)
      const rewards = new Contract(
        VOID_REWARDS_ADDRESS,
        VOID_REWARDS_ABI,
        provider
      )
      const token = new Contract(
        VOID_TOKEN_ADDRESS,
        VOID_TOKEN_ABI,
        provider
      )

      const [count, alreadyClaimed, tokenBalance] = await Promise.all([
        nft.mintedByWallet(wallet),
        rewards.claimedRewards(wallet),
        token.balanceOf(wallet),
      ])

      const countNumber = Number(count)
      const totalEntitlement =
        countNumber > 0
          ? await rewards.rewardForMintCount(countNumber)
          : 0n

      setMintCount(countNumber)
      setEntitlement(formatEther(totalEntitlement))
      setClaimed(formatEther(alreadyClaimed))
      setBalance(formatEther(tokenBalance))
      setError('')
    } catch {
      setError('Unable to load on-chain data. Please try refreshing.')
    }
  }

  useEffect(() => {
    setMessage('')
    setError('')
    refresh()
  }, [wallet])

  useEffect(() => {
    refreshPoolProgress()
  }, [message])

  const claimable = Math.max(
    0,
    Number(entitlement) - Number(claimed)
  )

  async function claimRewards() {
    setError('')
    setMessage('')

    if (!wallet) {
      onConnect()
      return
    }

    if (!window.ethereum) {
      setError('No compatible wallet detected.')
      return
    }

    try {
      setBusy(true)

      const chainId = await window.ethereum.request({
        method: 'eth_chainId',
      })

      if (chainId !== CHAIN_ID) {
        setMessage('Switching to BNB Smart Chain...')

        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: CHAIN_ID }],
        })
      }

      const provider = new BrowserProvider(window.ethereum as never)
      const signer = await provider.getSigner()
      const signerAddress = await signer.getAddress()

      if (signerAddress.toLowerCase() !== wallet.toLowerCase()) {
        throw new Error(
          'Wallet mismatch. Please reconnect the wallet you used to mint.'
        )
      }

      const rewardsRead = new Contract(
        VOID_REWARDS_ADDRESS,
        VOID_REWARDS_ABI,
        new JsonRpcProvider(RPC_URL)
      )

      const nftRead = new Contract(
        NFT_ADDRESS,
        NFT_ABI,
        new JsonRpcProvider(RPC_URL)
      )

      // Verify fresh eligibility directly from the blockchain.
      const freshCount = await nftRead.mintedByWallet(signerAddress)
      const freshClaimed = await rewardsRead.claimedRewards(signerAddress)

      const freshEntitlement =
        Number(freshCount) > 0
          ? await rewardsRead.rewardForMintCount(Number(freshCount))
          : 0n

      if (freshEntitlement <= freshClaimed) {
        setMessage('')
        setError('No unclaimed VOID rewards available for this wallet.')
        await refresh()
        return
      }

      const rewards = new Contract(
        VOID_REWARDS_ADDRESS,
        VOID_REWARDS_ABI,
        signer
      )

      setMessage('Please confirm the claim transaction in your wallet...')

      const tx = await rewards.claim()

      setMessage('Transaction submitted. Waiting for confirmation...')

      await tx.wait()
      await refreshPoolProgress()

      setMessage('VOID rewards claimed successfully!')

      await refresh()
    } catch (err: unknown) {
      setMessage('')

      const errorMessage =
        err instanceof Error ? err.message : 'Claim failed.'

      if (errorMessage.includes('4001') || errorMessage.toLowerCase().includes('rejected')) {
        setError('Transaction cancelled in wallet.')
      } else {
        setError(errorMessage)
      }
    } finally {
      setBusy(false)
    }
  }

  async function copyTokenAddress() {
    try {
      await navigator.clipboard.writeText(VOID_TOKEN_ADDRESS);
      setTokenCopied(true);
      window.setTimeout(() => setTokenCopied(false), 2000);
      setError('');
    } catch {
      setError('Copy failed. Please copy the address manually.');
    }
  }

  return (
    <section className="void-rewards" id="rewards">
      <div className="void-rewards-inner">
        <div className="void-rewards-heading">
          <small>VOID ECOSYSTEM REWARDS</small>
          <h2>Claim your <span>VOID.</span></h2>
          <p>
            NFT minters unlock cumulative VOID rewards.
            Connect the wallet you used to mint and claim your eligible tokens.
          </p>
        </div>

        <div style={{ margin: '24px 0', padding: '18px', background: '#17151f', border: '1px solid #383344', borderRadius: '12px' }}>
          <small style={{ display: 'block', color: '#a78bff', marginBottom: '10px' }}>OFFICIAL VOID TOKEN CONTRACT | BNB SMART CHAIN</small>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <code style={{ color: '#ffffff', overflowWrap: 'anywhere' }}>{VOID_TOKEN_ADDRESS}</code>
            <button type="button" className="void-refresh-btn" onClick={copyTokenAddress}>{tokenCopied ? "COPIED ?" : "COPY ADDRESS"}</button>
          </div>
          <small style={{ display: 'block', color: '#9997a8', marginTop: '10px' }}>Use this address to import VOID Token manually into your wallet. Verify the network is BNB Smart Chain Mainnet.</small>
        </div>

        {/* VOID GLOBAL POOL PROGRESS */}
        <div style={{ margin: "0 0 24px" }}>
          <div className="progress-text">
            <span>VOID rewards progress</span>
            <span>{Number(totalClaimed).toLocaleString()} / 50,000,000 claimed</span>
          </div>
          <div className="progress">
            <div style={{ width: `${Math.min(100, (Number(totalClaimed) / 50000000) * 100)}%` }}></div>
          </div>
        </div>

        <div className="void-rewards-grid">
          <div className="void-reward-stat">
            <small>YOUR NFT MINTS</small>
            <strong>{mintCount} / 10</strong>
          </div>

          <div className="void-reward-stat">
            <small>TOTAL ENTITLEMENT</small>
            <strong>{Number(entitlement).toLocaleString()} VOID</strong>
          </div>

          <div className="void-reward-stat">
            <small>ALREADY CLAIMED</small>
            <strong>{Number(claimed).toLocaleString()} VOID</strong>
          </div>

          <div className="void-reward-stat highlight">
            <small>AVAILABLE TO CLAIM</small>
            <strong>{claimable.toLocaleString()} VOID</strong>
          </div>

          <div className="void-reward-stat balance">
            <small>WALLET VOID BALANCE</small>
            <strong>{Number(balance).toLocaleString()} VOID</strong>
          </div>
        </div>

        <button
          className="void-claim-btn"
          onClick={claimRewards}
          disabled={busy || (!!wallet && claimable <= 0)}
        >
          {busy
            ? 'CLAIMING...'
            : wallet
              ? claimable > 0
                ? 'CLAIM VOID REWARDS'
                : 'NO REWARDS AVAILABLE'
              : 'CONNECT WALLET TO CLAIM'}
        </button>

        <button
          className="void-refresh-btn"
          onClick={refresh}
          disabled={busy}
        >
          REFRESH ON-CHAIN DATA
        </button>

        {message && <p className="void-reward-message">{message}</p>}
        {error && <p className="void-reward-error">{error}</p>}

        <p className="void-reward-note">
          Wallet VOID balance includes all tokens held by your address,
          including treasury tokens. It is separate from your NFT reward
          entitlement. Rewards are based on NFTs originally minted by your
          wallet, not current NFT ownership. Claiming requires a wallet
          transaction and BNB network gas.
        </p>
      </div>
    </section>
  )
}
