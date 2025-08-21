'use client';

import { useEffect, useMemo, useState } from 'react';
import { ConnectButton, WalletProvider, useCurrentAccount, useSignTransactionBlock } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui.js/transactions';
import { fromB64, toB64 } from '@mysten/sui.js/utils';
import { suiClient, GUESTBOOK_ID, EVENT_TYPE, PACKAGE_ID } from '../lib/sui';

type FeedItem = { author: string; content: string; };

export default function Page() {
  return (
    <WalletProvider>
      <div style={{ maxWidth: 560, margin: '40px auto', fontFamily: 'ui-sans-serif' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>On-Chain Guestbook</h1>
          <ConnectButton connectText="Cüzdan Bağla" />
        </header>
        <Guestbook />
        <footer style={{ marginTop: 24, opacity: .6, fontSize: 12 }}>
          Testnet • Enoki sponsorlu işlemler
        </footer>
      </div>
    </WalletProvider>
  );
}

function Guestbook() {
  const account = useCurrentAccount();
  const [input, setInput] = useState('');
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const { mutateAsync: signTransactionBlock } = useSignTransactionBlock();

  // Event aboneliği (gerçek zamanlı)
  useEffect(() => {
    let unsub = () => {};
    (async () => {
      // geçmişi çek (objedeki son 100 mesaj)
      try {
        const obj = await suiClient.getObject({
          id: GUESTBOOK_ID,
          options: { showContent: true },
        }) as any;
        const fields = obj.data?.content?.fields;
        if (fields?.messages) {
          const msgs = fields.messages as { fields: { author: string; content: number[] } }[];
          setFeed(msgs.map((m: any) => ({
            author: m.fields.author,
            content: new TextDecoder().decode(Uint8Array.from(m.fields.content)),
          })));
        }
      } catch {}

      // canlı event dinle
      unsub = await suiClient.subscribeEvent(
        { filter: { MoveEventType: EVENT_TYPE } },
        (evt) => {
          const { author, content } = (evt.parsedJson ?? {}) as { author: string; content: number[] };
          if (author && content) {
            setFeed((cur) => [...cur, { author, content: new TextDecoder().decode(Uint8Array.from(content)) }]);
          }
        },
      );
    })();
    return () => { unsub(); };
  }, []);

  const canSend = Boolean(account && input.trim().length > 0 && input.length <= 100);

  const sendMsg = async () => {
    if (!account) return;

    // 1) Transaction Kind üret
    const tx = new Transaction();
    tx.setSender(account.address);
    tx.moveCall({
      target: `${PACKAGE_ID}::guestbook::post`,
      arguments: [
        tx.object(GUESTBOOK_ID),
        tx.pure.string(input), // Move tarafında vector<u8>
      ],
    });

    const txKindBytes = await tx.build({ client: suiClient, onlyTransactionKind: true });

    // 2) Backend: sponsor başlat
    const start = await fetch('/api/sponsor/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transactionBlockKindBytes: toB64(txKindBytes) }),
    }).then((r) => r.json());

    if (start.error) throw new Error(start.error);

    const bytesToSign = start.transactionBytes as string; // base64

    // 3) Kullanıcı imzası
    const sigRes = await signTransactionBlock({ transactionBlock: bytesToSign });
    const userSignature = sigRes.signature;

    // 4) Backend: sponsor finalize
    const fin = await fetch('/api/sponsor/finalize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ digest: start.digest, userSignature }),
    }).then((r) => r.json());

    if (fin.error) throw new Error(fin.error);

    // 5) Ağa gönder
    const exec = await suiClient.executeTransactionBlock({
      transactionBlock: fin.sponsorSignedTransaction,
      signature: [], // gerekmez; sponsor imzası paket içinde
      options: { showEffects: true },
    });

    // başarılıysa input’u temizle
    setInput('');
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          placeholder="Kısa bir not bırak (max 100)"
          maxLength={100}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={{ flex: 1, padding: 10, border: '1px solid #ddd', borderRadius: 10 }}
        />
        <button
          onClick={sendMsg}
          disabled={!canSend}
          style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid #ddd', cursor: canSend ? 'pointer' : 'not-allowed' }}
        >
          Gönder
        </button>
      </div>

      <div style={{ marginTop: 20, display: 'grid', gap: 8 }}>
        {feed.map((m, i) => (
          <div key={i} style={{ border: '1px solid #eee', borderRadius: 10, padding: 10 }}>
            <div style={{ fontSize: 12, opacity: .6, marginBottom: 6 }}>{m.author}</div>
            <div>{m.content}</div>
          </div>
        ))}
      </div>
    </div>
  );
}