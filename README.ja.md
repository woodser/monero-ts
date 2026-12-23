# Monero TypeScript ライブラリ

RPC または [monero v0.18.5.4 'Fluorine Fermi'](https://github.com/monero-project/monero/tree/v0.18.5.4) への WebAssembly バインディングを使って Monero アプリを作る TypeScript ライブラリ。

* WebAssembly を使う Node.js とブラウザでのクライアントサイドウォレットをサポート。
* ウォレットとデーモンの RPC クライアントをサポート。
* マルチシグ、ビューオンリー、オフラインウォレットをサポート。
* ウォレットの型は [共通インターフェース](https://woodser.github.io/monero-ts/typedocs/classes/MoneroWallet.html) に準ずることで交換可能。
* 直感に強く堅牢であることが意図された明確に定義された [データモデルと API 仕様](https://woodser.github.io/monero-java/monero-spec.pdf)。
* 性質により [ウォレットの取引、送金、出力を照会](docs/developer_guide/query_data_model.md)。
* デーモンからのバイナリデータ（例：生ブロック）を取得して処理。
* チェーンにブロックが追加されたり、ウォレットが同期・送金・受領したときに通知を受け取る。
* 300 を超える合格した Mocha テスト。

## アーキテクチャ

<p align="center">
	<img width="85%" height="auto" src="https://raw.githubusercontent.com/woodser/monero-ts/master/docs/img/architecture.png"/><br>
	<i>RPC または <a href="https://github.com/monero-project/monero">monero-project/monero</a> への WebAssembly バインディングでブラウザや Node.js アプリを構築。ウォレット実装は共通インターフェース <a href="https://woodser.github.io/monero-ts/typedocs/classes/MoneroWallet.html">MoneroWallet.ts</a> に準ずることで交換可能。</i>
</p>

## サンプルコード

```typescript
// monero-ts をインポート（または型を個別にインポート）
import moneroTs from "monero-ts";

// デーモンに接続
let daemon = await moneroTs.connectToDaemonRpc("http://localhost:28081");
let height = await daemon.getHeight();        // 1523651
let txsInPool = await daemon.getTxPool();     // プール内の取引を取得

// monero-project への WebAssembly バインディングでニモニックからウォレット作成
let walletFull = await moneroTs.createWalletFull({
  path: "sample_wallet_full",
  password: "supersecretpassword123",
  networkType: moneroTs.MoneroNetworkType.TESTNET,
  seed: "hefty value scenic...",
  restoreHeight: 573936,
  server: { // url または MoneroRpcConnection を提供
    uri: "http://localhost:28081",
    username: "superuser",
    password: "abctesting123"
  }
});

// 進捗通知付きで同期
await walletFull.sync(new class extends moneroTs.MoneroWalletListener {
  async onSyncProgress(height: number, startHeight: number, endHeight: number, percentDone: number, message: string) {
    // 進捗バーに流す？
  }
});

// 5 秒ごとにバックグラウンド同期
await walletFull.startSyncing(5000);

// 資金の受領、確定、ロック解除時に通知を受け取る
let fundsReceived = false;
await walletFull.addListener(new class extends moneroTs.MoneroWalletListener {
  async onOutputReceived(output: moneroTs.MoneroOutputWallet) {
    let amount = output.getAmount();
    let txHash = output.getTx().getHash();
    let isConfirmed = output.getTx().getIsConfirmed();
    let isLocked = output.getTx().getIsLocked();
    fundsReceived = true;
  }
});

// ウォレット RPC に接続してウォレットを開く
let walletRpc = await moneroTs.connectToWalletRpc("http://localhost:28084", "rpc_user", "abc123");
await walletRpc.openWallet("sample_wallet_rpc", "supersecretpassword123");
let primaryAddress = await walletRpc.getPrimaryAddress(); // 555zgduFhmKd2o8rPUz...
let balance = await walletRpc.getBalance();   // 533648366742
let txs = await walletRpc.getTxs();           // ウォレットへの送金を含む取引を取得

// RPC ウォレットから WebAssembly ウォレットへ資金を送る
let createdTx = await walletRpc.createTx({
  accountIndex: 0,
  address: await walletFull.getAddress(1, 0),
  amount: 250000000000n, // 0.25 XMR を送る（原子単位）
  relay: false // true なら取引を作成してネットワークに中継
});
let fee = createdTx.getFee(); // 「送ってよろしいですか？...」
await walletRpc.relayTx(createdTx); // 取引を中継

// 受取人は 5 秒以内に未確定資金を受け取る
await new Promise(function(resolve) { setTimeout(resolve, 5000); });
assert(fundsReceived);

// WebAssembly ウォレットを保存して閉じる
await walletFull.close(true);

// 実行中リソース（例：ワーカー）を終了
await moneroTs.shutdown();
```

## ドキュメント

* [TypeDocs](https://woodser.github.io/monero-ts/typedocs/)
* [図解付きの API とモデル概要](https://woodser.github.io/monero-java/monero-spec.pdf)
* [ウォレットの作成](docs/developer_guide/creating_wallets.md)
* [データモデル：ブロック、取引、送金、出力](docs/developer_guide/data_model.md)
* [取引、送金、出力の取得](docs/developer_guide/query_data_model.md)
* [資金の送信](docs/developer_guide/sending_funds.md)
* [マルチシグウォレット](docs/developer_guide/multisig_wallets.md)
* [ビューオンリーとオフラインウォレット](docs/developer_guide/view_only_offline.md)
* [コネクションマネージャ](docs/developer_guide/connection_manager.md)
* [HTTPS と自己署名証明書](./docs/developer_guide/https_and_self_signed_certificates.md)
* [Tor の使用](docs/developer_guide/tor.md)
* [Mocha テスト](src/test)
* [前提のインストール](docs/developer_guide/installing_prerequisites.md)
* [入門 1：Node.js アプリの作成](docs/developer_guide/getting_started_p1.md)
* [入門 2：ウェブアプリの作成](docs/developer_guide/getting_started_p2.md)

## サンプルプロジェクト

* [サンプル Node.js アプリ](https://github.com/woodser/xmr-sample-node)
* [サンプル React アプリ](https://github.com/woodser/xmr-sample-react)
* [サンプル Next.js アプリ](https://github.com/woodser/xmr-sample-next)
* [サンプル Vite アプリ](https://github.com/woodser/xmr-sample-vite)
* [サンプル Webpack アプリ](https://github.com/woodser/xmr-sample-webpack)
* [サンプル Deno アプリ](https://github.com/woodser/xmr-sample-deno)

## 関連プロジェクト

* [monero-cpp](https://github.com/woodser/monero-cpp) — C++ ライブラリの対応物
* [monero-java](https://github.com/woodser/monero-java) — Java ライブラリの対応物
* [haveno-ts](https://github.com/haveno-dex/haveno-ts) — Haveno とその TypeScript ライブラリのテストに使用

## あなたのプロジェクトで monero-ts を使う

1. `cd your_project` または `mkdir your_project && cd your_project && npm init`
2. `npm install monero-ts`
3. アプリコードに `import moneroTs from "monero-ts"` を追加（または型を個別にインポート）。

#### Node.js で実行

Node 20 LTS 推奨。代替として Node 16 と 18 LTS は `--experimental-wasm-threads` フラグで動く。

#### ブラウザアプリの構築
1. アプリコードをブラウザ向けにバンドル。Webpack を使う例は [xmr-sample-webpack](https://github.com/woodser/xmr-sample-webpack)。
2. ./dist のアセットをウェブアプリのビルドディレクトリへコピー。

#### RPC サーバーの使用：
1. [Monero CLI](https://web.getmonero.org/downloads/) をダウンロードしてインストール。
2. monerod を起動、例：`./monerod --stagenet`（またはリモートデーモン）。
3. monero-wallet-rpc を起動、例：`./monero-wallet-rpc --daemon-address http://localhost:38081 --stagenet --rpc-bind-port 38084 --rpc-login rpc_user:abc123 --wallet-dir ./`

## ソースから WebAssembly バイナリをビルド

このプロジェクトは WebAssembly で Monero のソースをブラウザやその他の WebAssembly 対応環境向けにパッケージし実行する。

コンパイル済み WebAssembly バイナリは便宜上 ./dist にコミットされているが、これらのファイルはソースから独立にビルドできる：

1. emscripten をインストールして有効化。
	1. emscripten リポジトリをクローン：`git clone https://github.com/emscripten-core/emsdk.git`
	2. `cd emsdk`
	3. `git pull && ./emsdk install 3.1.66 && ./emsdk activate 3.1.66 && source ./emsdk_env.sh`
	4. `export EMSCRIPTEN=path/to/emsdk/upstream/emscripten`（システムに合わせて変更）
2. monero-ts リポジトリをクローン：`git clone --recursive https://github.com/woodser/monero-ts.git`
3. `cd monero-ts`
4. `./bin/update_submodules.sh`
5. monero-cpp サブモジュール（./external/monero-cpp）をシステムの [手順](https://github.com/woodser/monero-cpp#using-monero-cpp-in-your-project) に従ってビルド。これで全依存がインストールされる。unbound 1.19.0 をホームディレクトリ（`~/unbound-1.19.0`）へ必ずインストール。
6. `./bin/build_all.sh`（システムに合わせて [monero-project 依存](https://github.com/monero-project/monero#dependencies) を必要に応じてインストール）

## テストの実行

テストは CI で自動実行。ローカルで実行するにはまず [ソースからビルド](#building-webassembly-binaries-from-source)。テスト実行時に ./test_regtest に regtest ネットワークが自動作成・起動。

#### Node.js でテスト実行

```sh
# 全テスト
npm run test

# 記述でテストを絞る
npm run test -- --grep "Sample code demonstration"
```

#### ブラウザでテスト実行

1. ブラウザテストをビルドして配信：`./bin/build_dist.sh && ./bin/build_browser_tests.sh`
2. 別ターミナルでテストサーバー起動：`./bin/start_browser_test_servers.sh`
3. http://localhost:8080/tests.html を開く

## ライセンス

このプロジェクトは MIT でライセンスされる。

## 寄付

このライブラリが有益だったなら、継続開発を支える寄付をご検討ください。

<p align="center">
	<img src="donate.png" width="115" height="115"/><br>
	<code>46FR1GKVqFNQnDiFkH7AuzbUBrGQwz2VdaXTDD4jcjRE8YkkoTYTmZ2Vohsz9gLSqkj5EM6ai9Q7sBoX4FPPYJdGKQQXPVz</code>
</p>