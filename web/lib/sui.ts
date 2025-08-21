import { createNetworkConfig, SuiClient } from '@mysten/sui.js/client';

export const NETWORK = 'testnet' as const;

export const { networkConfig } = createNetworkConfig({
  testnet: { url: 'https://fullnode.testnet.sui.io:443' },
});

export const suiClient = new SuiClient({ url: networkConfig[NETWORK].url });
export const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID!;
export const MODULE = 'guestbook';
export const EVENT_TYPE = `${PACKAGE_ID}::${MODULE}::MessagePosted`;
export const GUESTBOOK_ID = process.env.NEXT_PUBLIC_GUESTBOOK_ID!;