# On-Chain Guestbook (Sui + Move + Enoki)

## Gereksinimler
- Node 18+
- Sui CLI (testnet)
- Sui Wallet
- Enoki Portal hesabı (testnet)

## 1) Move paketini deploy et
```bash
cd move/guestbook
sui move build
sui client switch --env testnet
sui client publish --gas-budget 100000000
sui client call --package <PACKAGE_ID> --module guestbook --function init --gas-budget 50000000